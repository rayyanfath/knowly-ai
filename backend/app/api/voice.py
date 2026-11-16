from __future__ import annotations

from datetime import datetime, timezone, timedelta
import logging
import threading
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
import httpx
from pydantic import BaseModel

from app.api.deps import Container, get_container

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/voice", tags=["voice"])

# Daily voice sessions tracker: client_ip -> (date_str "YYYY-MM-DD", count)
_daily_sessions: dict[str, tuple[str, int]] = {}
_daily_lock = threading.Lock()


class VoiceSessionRequest(BaseModel):
    api_key: str | None = None
    provider: str | None = None  # "gemini" (default) or "openai"
    model: str | None = None
    voice: str | None = None


class VoiceSessionResponse(BaseModel):
    token: str
    client_secret: str
    provider: str
    model: str
    voice: str
    max_duration_seconds: int
    remaining_sessions_today: int
    max_sessions_per_day: int
    session_id: str | None = None
    expires_at: int | None = None


def _get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        parts = [p.strip() for p in forwarded.split(",") if p.strip()]
        if parts:
            return parts[0]
    real_ip = request.headers.get("x-real-ip") or request.headers.get("cf-connecting-ip")
    if real_ip:
        return real_ip.strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown-client"


@router.post("/session", response_model=VoiceSessionResponse)
async def create_voice_session(
    request: Request,
    body: VoiceSessionRequest | None = None,
    c: Container = Depends(get_container),
) -> VoiceSessionResponse:
    """Create an ephemeral client token for Gemini Live API (or OpenAI Realtime Voice WebRTC).

    Enforces 5-minute maximum session duration and 3 sessions per day quota per client.
    """
    client_ip = _get_client_ip(request)
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    max_sessions = c.settings.voice_max_sessions_per_day
    max_duration = c.settings.voice_max_duration_seconds

    # 1. Enforce Daily Limit (3 sessions per day)
    with _daily_lock:
        stored = _daily_sessions.get(client_ip)
        current_count = stored[1] if (stored and stored[0] == today_str) else 0

        if current_count >= max_sessions:
            raise HTTPException(
                status_code=429,
                detail=(
                    f"Batas harian tercapai. Anda hanya dapat menggunakan maksimal {max_sessions} "
                    "sesi suara Gemini Live per hari. Silakan coba kembali besok."
                ),
            )

    provider = (body.provider.strip().lower() if body and body.provider else None) or "gemini"

    # --- GEMINI LIVE API IMPLEMENTATION (DEFAULT) ---
    if provider == "gemini":
        gemini_key = (
            (body.api_key.strip() if body and body.api_key else None)
            or c.settings.gemini_api_key
            or c.settings.llm_fallback_api_key
        )
        if not gemini_key:
            raise HTTPException(
                status_code=400,
                detail=(
                    "GEMINI_API_KEY belum dikonfigurasi di server. Silakan masukkan "
                    "Gemini API Key Anda untuk mengaktifkan Knowly Voice Assistant."
                ),
            )

        model = (body.model if body and body.model else None) or c.settings.gemini_live_model
        voice = (body.voice if body and body.voice else None) or c.settings.gemini_live_voice

        # Request Ephemeral Auth Token from Google Generative Language API
        now = datetime.now(timezone.utc)
        expire_time = (now + timedelta(minutes=30)).strftime("%Y-%m-%dT%H:%M:%SZ")
        new_session_expire_time = (now + timedelta(minutes=2)).strftime("%Y-%m-%dT%H:%M:%SZ")

        payload = {
            "uses": 1,
            "expireTime": expire_time,
            "newSessionExpireTime": new_session_expire_time,
        }

        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
                    headers={
                        "x-goog-api-key": gemini_key,
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
        except httpx.RequestError as exc:
            logger.error("gemini_auth_tokens_connection_error", extra={"ctx": {"error": str(exc)}})
            raise HTTPException(
                status_code=502,
                detail="Gagal menghubungi server Google Gemini API. Periksa koneksi jaringan server.",
            )

        if resp.status_code != 200:
            err_msg = ""
            try:
                err_data = resp.json()
                err_msg = err_data.get("error", {}).get("message") or err_data.get("message", "")
            except Exception:
                err_msg = resp.text[:200]
            logger.warning(
                "gemini_auth_tokens_rejected",
                extra={"ctx": {"status": resp.status_code, "msg": err_msg}},
            )
            raise HTTPException(
                status_code=resp.status_code if resp.status_code < 500 else 502,
                detail=err_msg or f"Google Gemini API mengembalikan status {resp.status_code}.",
            )

        data = resp.json()
        token_name = data.get("name")
        if not token_name:
            raise HTTPException(
                status_code=502,
                detail="Google Gemini API tidak mengembalikan token name yang valid.",
            )

        # Increment daily usage count
        with _daily_lock:
            stored = _daily_sessions.get(client_ip)
            count = (stored[1] + 1) if (stored and stored[0] == today_str) else 1
            _daily_sessions[client_ip] = (today_str, count)
            remaining = max(0, max_sessions - count)

        return VoiceSessionResponse(
            token=token_name,
            client_secret=token_name,
            provider="gemini",
            model=model,
            voice=voice,
            max_duration_seconds=max_duration,
            remaining_sessions_today=remaining,
            max_sessions_per_day=max_sessions,
        )

    # --- OPENAI REALTIME API (FALLBACK / ALTERNATIVE) ---
    openai_key = (
        (body.api_key.strip() if body and body.api_key else None)
        or c.settings.openai_api_key
    )
    if not openai_key and c.settings.llm_api_key and c.settings.llm_api_key.startswith("sk-"):
        openai_key = c.settings.llm_api_key

    if not openai_key:
        raise HTTPException(
            status_code=400,
            detail=(
                "OPENAI_API_KEY belum dikonfigurasi di server. Silakan masukkan "
                "OpenAI API Key Anda untuk mengaktifkan Knowly Voice Assistant."
            ),
        )

    preferred_model = (body.model if body and body.model else None) or c.settings.openai_realtime_model
    voice = (body.voice if body and body.voice else None) or c.settings.openai_realtime_voice

    model_candidates = list(
        dict.fromkeys([
            preferred_model,
            "gpt-4o-mini-realtime-preview",
            "gpt-4o-realtime-preview",
            "gpt-4o-realtime-preview-2024-12-17",
            "gpt-4o-realtime-preview-2024-10-01",
        ])
    )

    instructions = (
        "Anda adalah Knowly AI Voice Assistant, asisten riset dan kecerdasan dokumen cerdas yang ramah, "
        "responsif, dan alami, dikembangkan oleh Rayyan Fathan Addani. "
        "Berkomunikasilah dalam bahasa Indonesia yang santun, alami, dan tidak terlalu formal. "
        "Berikan jawaban yang ringkas, jelas, padat, dan langsung ke inti permasalahan karena ini percakapan suara real-time. "
        "Jangan pernah mengarang fakta jika tidak tahu; katakan secara jujur dan tawarkan alternatif bantuan."
    )

    last_resp: httpx.Response | None = None
    selected_model = preferred_model

    for model in model_candidates:
        selected_model = model
        payload = {
            "model": model,
            "voice": voice,
            "modalities": ["audio", "text"],
            "instructions": instructions,
            "input_audio_transcription": {"model": "whisper-1"},
            "turn_detection": {
                "type": "server_vad",
                "threshold": 0.5,
                "prefix_padding_ms": 300,
                "silence_duration_ms": 500,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/realtime/sessions",
                    headers={
                        "Authorization": f"Bearer {openai_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                last_resp = resp
                if resp.status_code == 200:
                    break
                err_text = resp.text.lower()
                if "does not exist" not in err_text and "not have access" not in err_text:
                    break
        except httpx.RequestError as exc:
            logger.error("openai_realtime_connection_error", extra={"ctx": {"error": str(exc)}})
            raise HTTPException(
                status_code=502,
                detail="Gagal menghubungi server OpenAI Realtime API. Periksa koneksi jaringan server.",
            )

    resp = last_resp
    if resp is None or resp.status_code != 200:
        err_msg = ""
        if resp is not None:
            try:
                err_msg = resp.json().get("error", {}).get("message", "")
            except Exception:
                err_msg = resp.text[:200]
        raise HTTPException(
            status_code=resp.status_code if resp and resp.status_code < 500 else 502,
            detail=err_msg or f"OpenAI Realtime API mengembalikan status {resp.status_code if resp else 502}.",
        )

    data_openai = resp.json()
    secret = data_openai.get("client_secret", {}).get("value")
    if not secret:
        raise HTTPException(
            status_code=502,
            detail="OpenAI Realtime API tidak mengembalikan client_secret yang valid.",
        )

    # Increment daily usage count
    with _daily_lock:
        stored = _daily_sessions.get(client_ip)
        count = (stored[1] + 1) if (stored and stored[0] == today_str) else 1
        _daily_sessions[client_ip] = (today_str, count)
        remaining = max(0, max_sessions - count)

    return VoiceSessionResponse(
        token=secret,
        client_secret=secret,
        provider="openai",
        expires_at=data_openai.get("client_secret", {}).get("expires_at"),
        session_id=data_openai.get("id"),
        model=data_openai.get("model", selected_model),
        voice=data_openai.get("voice", voice),
        max_duration_seconds=max_duration,
        remaining_sessions_today=remaining,
        max_sessions_per_day=max_sessions,
    )
