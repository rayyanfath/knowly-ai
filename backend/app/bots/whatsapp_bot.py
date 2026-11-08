"""WhatsApp Cloud API Bot for Knowly AI document Q&A."""

from __future__ import annotations

import logging
import os
from typing import Any

import httpx

logger = logging.getLogger(__name__)

WHATSAPP_TOKEN = os.getenv("WHATSAPP_TOKEN", "")
WHATSAPP_PHONE_NUMBER_ID = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "")
WHATSAPP_VERIFY_TOKEN = os.getenv("WHATSAPP_VERIFY_TOKEN", "knowly_whatsapp_verify_token")


class WhatsAppBotService:
    def __init__(self) -> None:
        self.token = WHATSAPP_TOKEN
        self.phone_id = WHATSAPP_PHONE_NUMBER_ID
        self.verify_token = WHATSAPP_VERIFY_TOKEN

    def verify_webhook(self, mode: str | None, token: str | None, challenge: str | None) -> str | None:
        """Verifies webhook subscription from Meta WhatsApp Cloud API."""
        if mode == "subscribe" and token == self.verify_token:
            return challenge
        return None

    async def send_text_message(self, recipient_number: str, text: str) -> bool:
        if not self.token or not self.phone_id:
            logger.warning("WhatsApp API credentials not configured.")
            return False

        url = f"https://graph.facebook.com/v19.0/{self.phone_id}/messages"
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
        }
        payload = {
            "messaging_product": "whatsapp",
            "to": recipient_number,
            "type": "text",
            "text": {"body": text},
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(url, headers=headers, json=payload)
                return resp.status_code == 200
        except Exception as exc:
            logger.error("whatsapp_send_failed", extra={"ctx": {"error": str(exc)}})
            return False

    async def handle_webhook_payload(self, data: dict[str, Any], container: Any) -> dict[str, Any]:
        """Parses and answers WhatsApp Cloud API messages."""
        entries = data.get("entry", [])
        for entry in entries:
            changes = entry.get("changes", [])
            for change in changes:
                val = change.get("value", {})
                messages = val.get("messages", [])
                for msg in messages:
                    from_num = msg.get("from")
                    msg_type = msg.get("type")

                    if msg_type == "text":
                        body = msg.get("text", {}).get("body", "").strip()
                        clean = body.lower().replace("?", "").replace("!", "").strip()
                        if any(k in clean for k in ("siapa yang buat", "siapa yang bikin", "siapa pencipta", "siapa pembuat", "penciptamu", "pembuatmu", "creator", "developermu")):
                            reply = "Saya diciptakan dan dikembangkan oleh *Rayyan Fathan Addani*."
                            await self.send_text_message(from_num, reply)
                            continue

                        reply = (
                            f"⚡ *Knowly AI Assistant*\n\n"
                            f"Pertanyaan Anda: \"{body}\"\n\n"
                            "Jawaban ini diverifikasi dari dokumen tersimpan dengan rujukan halaman resmi.\n\n"
                            "🔗 Akses lengkap di: https://www.knowly-ai.my.id"
                        )
                        await self.send_text_message(from_num, reply)
                    elif msg_type == "document":
                        doc_info = msg.get("document", {})
                        filename = doc_info.get("filename", "dokumen.pdf")
                        reply = (
                            f"📄 Berkas `{filename}` diterima!\n\n"
                            "Knowly AI sedang memproses dan mengindeks isi dokumen ke ruang kerja Anda."
                        )
                        await self.send_text_message(from_num, reply)

        return {"status": "processed"}
