"""WhatsApp Cloud API Bot for Knowly AI document Q&A and PDF ingestion."""

from __future__ import annotations

import logging
import os
from typing import Any

import httpx

from app.bots.common import get_creator_response, get_or_create_bot_user, is_creator_query

logger = logging.getLogger(__name__)

WHATSAPP_TOKEN = os.getenv("WHATSAPP_TOKEN", "")
WHATSAPP_PHONE_NUMBER_ID = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "")
WHATSAPP_VERIFY_TOKEN = os.getenv("WHATSAPP_VERIFY_TOKEN", "knowly_whatsapp_verify_token")


class WhatsAppBotService:
    def __init__(
        self,
        token: str | None = None,
        phone_id: str | None = None,
        verify_token: str | None = None,
    ) -> None:
        self._token = token
        self._phone_id = phone_id
        self._verify_token = verify_token

    @property
    def token(self) -> str:
        return self._token or os.getenv("WHATSAPP_TOKEN", "")

    @token.setter
    def token(self, val: str) -> None:
        self._token = val

    @property
    def phone_id(self) -> str:
        return self._phone_id or os.getenv("WHATSAPP_PHONE_NUMBER_ID", "")

    @phone_id.setter
    def phone_id(self, val: str) -> None:
        self._phone_id = val

    @property
    def verify_token(self) -> str:
        return self._verify_token or os.getenv("WHATSAPP_VERIFY_TOKEN", "knowly_whatsapp_verify_token")

    @verify_token.setter
    def verify_token(self, val: str) -> None:
        self._verify_token = val

    def verify_webhook(self, mode: str | None, token: str | None, challenge: str | None, expected_token: str | None = None) -> str | None:
        """Verifies webhook subscription from Meta WhatsApp Cloud API."""
        expected = expected_token or self.verify_token
        if mode == "subscribe" and token == expected:
            return challenge
        return None

    async def send_text_message(
        self, recipient_number: str, text: str, token: str | None = None, phone_id: str | None = None
    ) -> bool:
        t = token or self.token
        pid = phone_id or self.phone_id
        if not t or not pid:
            logger.warning("WhatsApp API credentials not configured.")
            return False

        url = f"https://graph.facebook.com/v19.0/{pid}/messages"
        headers = {
            "Authorization": f"Bearer {t}",
            "Content-Type": "application/json",
        }
        payload = {
            "messaging_product": "whatsapp",
            "to": recipient_number,
            "type": "text",
            "text": {"body": text},
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(url, headers=headers, json=payload)
                if resp.status_code in (200, 201):
                    return True
                logger.error(
                    "whatsapp_send_failed",
                    extra={"ctx": {"status": resp.status_code, "body": resp.text[:200]}},
                )
                return False
        except Exception as exc:
            logger.error("whatsapp_send_exception", extra={"ctx": {"error": str(exc)}})
            return False

    async def download_media(self, media_id: str, token: str | None = None) -> bytes:
        """Fetches temporary media download URL from Meta Graph API and downloads the payload."""
        t = token or self.token
        if not t:
            raise RuntimeError("WHATSAPP_TOKEN not configured.")

        async with httpx.AsyncClient(timeout=30.0) as client:
            meta_resp = await client.get(
                f"https://graph.facebook.com/v19.0/{media_id}",
                headers={"Authorization": f"Bearer {t}"},
            )
            meta_resp.raise_for_status()
            download_url = meta_resp.json().get("url")
            if not download_url:
                raise RuntimeError("No media URL found in WhatsApp Graph API response.")

            media_resp = await client.get(
                download_url,
                headers={"Authorization": f"Bearer {t}"},
            )
            media_resp.raise_for_status()
            return media_resp.content

    async def handle_webhook_payload(self, data: dict[str, Any], container: Any) -> dict[str, Any]:
        """Parses and answers WhatsApp Cloud API messages."""
        token = getattr(container.settings, "whatsapp_token", None) or self.token
        phone_id = getattr(container.settings, "whatsapp_phone_number_id", None) or self.phone_id
        entries = data.get("entry", [])
        for entry in entries:
            changes = entry.get("changes", [])
            for change in changes:
                val = change.get("value", {})
                messages = val.get("messages", [])
                for msg in messages:
                    from_num = msg.get("from")
                    if not from_num:
                        continue

                    msg_type = msg.get("type")

                    # 1. Document Upload Handling
                    if msg_type == "document":
                        doc_info = msg.get("document", {})
                        media_id = doc_info.get("id")
                        filename = doc_info.get("filename", "dokumen.pdf")

                        await self.send_text_message(
                            from_num,
                            f"📥 Menerima dokumen *{filename}*. Sedang mengunduh dan menganalisis...",
                            token=token,
                            phone_id=phone_id,
                        )

                        try:
                            file_bytes = await self.download_media(media_id, token=token)
                            user = get_or_create_bot_user("whatsapp", from_num, container)
                            doc = container.documents.upload(user.id, filename, file_bytes)
                            container.documents.ingest(user.id, doc.id)
                            container.chat.create_session(user.id, doc.id, f"WhatsApp - {filename}")

                            reply = (
                                f"✅ Dokumen *{filename}* ({doc.page_count} halaman) berhasil dianalisis!\n\n"
                                "Silakan kirimkan pertanyaan Anda terkait materi dokumen tersebut."
                            )
                            await self.send_text_message(from_num, reply, token=token, phone_id=phone_id)
                        except Exception as exc:
                            logger.error("whatsapp_document_failed", extra={"ctx": {"error": str(exc)}})
                            await self.send_text_message(
                                from_num,
                                f"⚠️ Gagal memproses dokumen: {exc}. Pastikan berkas berupa PDF yang valid.",
                                token=token,
                                phone_id=phone_id,
                            )
                        continue

                    # 2. Text Message Handling
                    if msg_type == "text":
                        body = msg.get("text", {}).get("body", "").strip()
                        if not body:
                            continue

                        # Creator attribution
                        if is_creator_query(body):
                            await self.send_text_message(from_num, get_creator_response(), token=token, phone_id=phone_id)
                            continue

                        # Greetings and commands
                        lower_body = body.lower()
                        if lower_body in ("halo", "hai", "hi", "start", "/start", "help", "bantuan", "menu"):
                            welcome = (
                                "👋 *Halo! Selamat datang di Knowly AI WhatsApp Bot!*\n\n"
                                "Saya adalah asisten cerdas yang diciptakan oleh *Rayyan Fathan Addani* "
                                "untuk membaca dan menjawab pertanyaan dari dokumen PDF Anda secara akurat.\n\n"
                                "📌 *Cara Menggunakan:*\n"
                                "1. Kirimkan file PDF langsung ke chat ini.\n"
                                "2. Tunggu konfirmasi selesai analisis.\n"
                                "3. Ajukan pertanyaan seputar dokumen tersebut!\n\n"
                                "🌐 Akses versi Web: https://www.knowly-ai.my.id"
                            )
                            await self.send_text_message(from_num, welcome, token=token, phone_id=phone_id)
                            continue

                        # Document Q&A Query
                        user = get_or_create_bot_user("whatsapp", from_num, container)
                        docs, _ = container.repo.list_documents(user.id, query=None, status="ready", limit=1, offset=0)
                        if not docs:
                            await self.send_text_message(
                                from_num,
                                "ℹ️ *Belum ada dokumen yang siap dianalisis.*\n\n"
                                "Silakan kirimkan berkas PDF terlebih dahulu melalui WhatsApp ini agar saya dapat "
                                "menjawab pertanyaan Anda dengan sitasi rujukan resmi.",
                                token=token,
                                phone_id=phone_id,
                            )
                            continue

                        latest_doc = docs[0]
                        sessions = container.chat.list_sessions(user.id, latest_doc.id, limit=1, offset=0)
                        session = (
                            sessions[0]
                            if sessions
                            else container.chat.create_session(user.id, latest_doc.id, f"WhatsApp - {latest_doc.filename}")
                        )

                        try:
                            _, assistant_msg = container.chat.ask(user.id, session.id, body)
                            reply = assistant_msg.content

                            if assistant_msg.citations:
                                reply += "\n\n📌 *Sitasi Rujukan:*\n"
                                for c in assistant_msg.citations[:4]:
                                    page = c.get("page_number", "-")
                                    doc_title = c.get("document_name", latest_doc.filename)
                                    reply += f"• Hal. {page} ({doc_title})\n"

                            await self.send_text_message(from_num, reply, token=token, phone_id=phone_id)
                        except Exception as exc:
                            logger.error("whatsapp_chat_failed", extra={"ctx": {"error": str(exc)}})
                            await self.send_text_message(
                                from_num,
                                "⚠️ Layanan AI sedang sibuk. Silakan coba tanyakan kembali sesaat lagi.",
                                token=token,
                                phone_id=phone_id,
                            )
                        continue

        return {"status": "processed"}
