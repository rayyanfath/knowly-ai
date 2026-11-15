"""Common utilities and user management for Knowly AI Chatbots (Telegram & WhatsApp)."""

from __future__ import annotations

import logging
import secrets
from typing import Any

from app.core.security import hash_password
from app.domain import User

logger = logging.getLogger(__name__)

CREATOR_NAME = "Rayyan Fathan Addani"
CREATOR_KEYWORDS = (
    "siapa yang buat",
    "siapa yang membuat",
    "siapa yang bikin",
    "siapa membuat",
    "siapa bikin",
    "siapa pencipta",
    "siapa pembuat",
    "penciptamu",
    "pembuatmu",
    "pembuat",
    "creator",
    "developermu",
    "developer",
    "who created",
    "who made",
    "siapa yang ngembangin",
    "siapa yang program",
)


def is_creator_query(text: str) -> bool:
    clean = text.lower().replace("?", "").replace("!", "").strip()
    return any(k in clean for k in CREATOR_KEYWORDS)


def get_creator_response() -> str:
    return (
        f"Halo! Saya adalah Knowly AI, asisten cerdas yang diciptakan dan dikembangkan "
        f"oleh *{CREATOR_NAME}*.\n\n"
        "Saya dirancang untuk membaca, menganalisis, dan menjawab pertanyaan seputar "
        "dokumen Anda dengan rujukan sitasi halaman resmi dan terverifikasi."
    )


def get_or_create_bot_user(platform: str, identifier: str, container: Any) -> User:
    """Ensures a persistent User identity exists in Knowly AI for this chat contact."""
    email = f"{platform}_{identifier}@bot.knowly-ai.my.id"
    user = container.repo.get_user_by_email(email)
    if user is None:
        temp_pwd = secrets.token_urlsafe(32)
        pwd_hash = hash_password(temp_pwd)
        user = container.repo.create_user(email, pwd_hash)
        logger.info("bot_user_created", extra={"ctx": {"platform": platform, "email": email, "user_id": str(user.id)}})
    return user
