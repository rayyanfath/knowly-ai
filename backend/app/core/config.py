"""Settings read from environment variables and validated at startup."""

from __future__ import annotations

import os
from typing import Literal

from pydantic import Field, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.rag.types import RagConfig


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    environment: str = "development"

    # Required
    database_url: str
    jwt_secret: str = Field(min_length=32)
    llm_api_key: str
    llm_model: str

    # LLM (any OpenAI-compatible endpoint)
    llm_base_url: str = "https://api.openai.com/v1"
    llm_timeout_seconds: float = 60.0
    llm_max_retries: int = Field(2, ge=0, le=5)
    llm_temperature: float = 0.0

    # LLM Load Balancer & Failover
    llm_strategy: Literal["failover", "round_robin"] = "failover"
    llm_endpoints_json: str | None = None
    llm_fallback_base_url: str | None = None
    llm_fallback_api_key: str | None = None
    llm_fallback_model: str | None = None
    llm_cooldown_seconds: float = Field(30.0, ge=1.0)

    # Embeddings
    embedding_provider: Literal["sentence-transformers", "openai", "hashing"] = (
        "sentence-transformers"
    )
    embedding_model: str = "paraphrase-multilingual-MiniLM-L12-v2"
    embedding_dimension: int = 384
    embedding_base_url: str = "https://api.openai.com/v1"
    embedding_api_key: str = ""

    # Storage and limits
    storage_dir: str = "./data/uploads"
    max_upload_mb: int = Field(20, ge=1)
    max_pdf_pages: int = Field(300, ge=1)

    # OAuth & Security Providers
    google_client_id: str | None = None
    google_client_secret: str | None = None
    github_client_id: str | None = None
    github_client_secret: str | None = None
    microsoft_client_id: str | None = None
    microsoft_client_secret: str | None = None
    cf_turnstile_secret: str | None = None

    # Email & Password Reset (Resend)
    resend_api_key: str | None = None
    resend_from_email: str = "Knowly AI <onboarding@resend.dev>"
    app_base_url: str = "https://www.knowly-ai.my.id"
    password_reset_expire_minutes: int = 30

    # Operational Email Alerts (sent via Resend; never exposed in web UI)
    alert_email_to: str | None = None
    alert_cooldown_seconds: int = Field(900, ge=10)
    alert_enabled: bool = True

    # OpenAI Realtime Voice
    openai_api_key: str | None = None
    openai_realtime_model: str = "gpt-4o-mini-realtime-preview"
    openai_realtime_voice: str = "alloy"

    # Gemini Live Voice
    gemini_api_key: str | None = None
    gemini_live_model: str = "models/gemini-2.0-flash-exp"
    gemini_live_voice: str = "Aoede"
    voice_max_duration_seconds: int = 300
    voice_max_sessions_per_day: int = 3

    # Bots (Telegram & WhatsApp)
    telegram_bot_token: str | None = None
    whatsapp_token: str | None = None
    whatsapp_phone_number_id: str | None = None
    whatsapp_verify_token: str = "knowly_whatsapp_verify_token"

    # RAG
    chunk_size_tokens: int = Field(600, ge=50)
    chunk_overlap_tokens: int = Field(100, ge=0)
    retrieval_top_k: int = Field(5, ge=1, le=20)
    min_relevance: float | None = None
    chat_history_messages: int = Field(6, ge=0, le=20)

    # Auth
    jwt_expire_minutes: int = 720

    # HTTP
    cors_origins: str = "http://localhost:3000,https://www.knowly-ai.my.id,https://knowly-ai.my.id,https://knowly-ai.vercel.app"
    rate_limit_auth_per_minute: int = 10
    rate_limit_upload_per_minute: int = 10
    rate_limit_chat_per_minute: int = 20
    stuck_document_minutes: int = 15

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def alert_email_list(self) -> list[str]:
        if not self.alert_email_to:
            return []
        return [e.strip() for e in self.alert_email_to.split(",") if e.strip()]

    def rag_config(self) -> RagConfig:
        return RagConfig(
            max_upload_bytes=self.max_upload_mb * 1024 * 1024,
            max_pages=self.max_pdf_pages,
            chunk_size_tokens=self.chunk_size_tokens,
            chunk_overlap_tokens=self.chunk_overlap_tokens,
            top_k=self.retrieval_top_k,
            min_relevance=self.min_relevance,
            history_messages=self.chat_history_messages,
        )


class ConfigurationError(RuntimeError):
    pass


def load_settings() -> Settings:
    from dotenv import load_dotenv

    load_dotenv()
    load_dotenv(".env")
    load_dotenv("../.env")

    for key, val in list(os.environ.items()):
        stripped_key = key.strip()
        if stripped_key != key:
            os.environ[stripped_key] = val.strip() if isinstance(val, str) else val

    try:
        settings = Settings()  # type: ignore[call-arg]
    except ValidationError as exc:
        lines = [
            f"  - {'.'.join(str(p) for p in e['loc']).upper()}: {e['msg']}"
            for e in exc.errors()
        ]
        raise ConfigurationError(
            "Konfigurasi tidak valid. Periksa variabel environment (lihat .env.example):\n"
            + "\n".join(lines)
        ) from None
    if settings.chunk_overlap_tokens >= settings.chunk_size_tokens:
        raise ConfigurationError("CHUNK_OVERLAP_TOKENS harus lebih kecil dari CHUNK_SIZE_TOKENS.")
    return settings
