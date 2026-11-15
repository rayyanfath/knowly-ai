"""API endpoints for Telegram and WhatsApp Bot Webhooks."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, Depends, Query, Request, Response

from app.api.deps import Container, get_container
from app.bots.telegram_bot import TelegramBotService
from app.bots.whatsapp_bot import WhatsAppBotService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/bots", tags=["bots"])

telegram_bot = TelegramBotService()
whatsapp_bot = WhatsAppBotService()


@router.get("/status")
def bot_status(c: Container = Depends(get_container)) -> dict[str, Any]:
    """Returns status and configuration of Telegram & WhatsApp bots."""
    tg_token = c.settings.telegram_bot_token or telegram_bot.token
    wa_token = c.settings.whatsapp_token or whatsapp_bot.token
    wa_phone = c.settings.whatsapp_phone_number_id or whatsapp_bot.phone_id
    return {
        "status": "online",
        "telegram": {
            "configured": bool(tg_token),
            "webhook_path": "/api/v1/bots/telegram/webhook",
        },
        "whatsapp": {
            "configured": bool(wa_token and wa_phone),
            "webhook_path": "/api/v1/bots/whatsapp/webhook",
        },
    }


# Telegram Webhook
@router.post("/telegram/webhook")
async def telegram_webhook(
    request: Request,
    c: Container = Depends(get_container),
) -> dict[str, Any]:
    payload = await request.json()
    return await telegram_bot.handle_update(payload, c)


# WhatsApp Cloud API Webhook Verification (GET)
@router.get("/whatsapp/webhook")
def whatsapp_verify_webhook(
    hub_mode: str = Query(alias="hub.mode", default=""),
    hub_challenge: str = Query(alias="hub.challenge", default=""),
    hub_verify_token: str = Query(alias="hub.verify_token", default=""),
    c: Container = Depends(get_container),
) -> Response:
    expected = c.settings.whatsapp_verify_token or whatsapp_bot.verify_token
    challenge = whatsapp_bot.verify_webhook(hub_mode, hub_verify_token, hub_challenge, expected_token=expected)
    if challenge:
        return Response(content=challenge, media_type="text/plain")
    return Response(content="Forbidden", status_code=403)


# WhatsApp Cloud API Incoming Messages (POST)
@router.post("/whatsapp/webhook")
async def whatsapp_incoming_webhook(
    request: Request,
    c: Container = Depends(get_container),
) -> dict[str, Any]:
    payload = await request.json()
    return await whatsapp_bot.handle_webhook_payload(payload, c)
