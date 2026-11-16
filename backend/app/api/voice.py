from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
import httpx
from pydantic import BaseModel

from app.api.deps import Container, get_container

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/voice", tags=["voice"])


class VoiceSessionRequest(BaseModel):
    api_key: str | None = None
    model: str | None = None
    voice: str | None = None


class VoiceSessionResponse(BaseModel):
    client_secret: str
    expires_at: int | None = None
    session_id: str | None = None
    model: str
    voice: str


@router.post("/session", response_model=VoiceSessionResponse)
async def create_voice_session(
    body: VoiceSessionRequest | None = None,
    c: Container = Depends(get_container),
) -> VoiceSessionResponse:
    """Create an ephemeral client secret for OpenAI Realtime Voice WebRTC."""
    api_key = (
        (body.api_key.strip() if body and body.api_key else None)
        or c.settings.openai_api_key
    )
    if not api_key and c.settings.llm_api_key and c.settings.llm_api_key.startswith("sk-"):
        api_key = c.settings.llm_api_key

    # Check if a valid OpenAI key is available
    if not api_key:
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
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                last_resp = resp
                if resp.status_code == 200:
                    break
                # If error is not model access related (e.g. invalid auth), stop trying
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
        if "does not exist" in err_msg.lower() or "not have access" in err_msg.lower():
            err_msg = (
                "Akun OpenAI Anda belum memiliki akses ke Realtime API (model tidak ditemukan). "
                "Pastikan akun Anda di platform.openai.com memiliki saldo kredit aktif minimal $5 di menu Billing."
            )
        raise HTTPException(
            status_code=resp.status_code if resp and resp.status_code < 500 else 502,
            detail=err_msg or f"OpenAI Realtime API mengembalikan status {resp.status_code if resp else 502}.",
        )

    data: dict[str, Any] = resp.json()
    secret = data.get("client_secret", {}).get("value")
    if not secret:
        raise HTTPException(
            status_code=502,
            detail="OpenAI Realtime API tidak mengembalikan client_secret yang valid.",
        )

    return VoiceSessionResponse(
        client_secret=secret,
        expires_at=data.get("client_secret", {}).get("expires_at"),
        session_id=data.get("id"),
        model=data.get("model", model),
        voice=data.get("voice", voice),
    )
