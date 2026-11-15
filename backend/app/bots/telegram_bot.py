"""Telegram Bot for Knowly AI document Q&A and PDF ingestion."""

from __future__ import annotations

import asyncio
import logging
import os
from typing import Any

import httpx

from app.bots.common import get_creator_response, get_or_create_bot_user, is_creator_query

logger = logging.getLogger(__name__)

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
KNOWLY_API_BASE = os.getenv("KNOWLY_API_BASE", "http://127.0.0.1:8000")


class TelegramBotService:
    def __init__(self, token: str | None = None) -> None:
        self.token = token or os.getenv("TELEGRAM_BOT_TOKEN", "")
        self.api_url = f"https://api.telegram.org/bot{self.token}" if self.token else ""

    async def send_message(self, chat_id: int | str, text: str, parse_mode: str | None = "Markdown") -> bool:
        if not self.token or not self.api_url:
            logger.warning("Telegram bot token not configured.")
            return False

        payload: dict[str, Any] = {"chat_id": chat_id, "text": text}
        if parse_mode:
            payload["parse_mode"] = parse_mode

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(f"{self.api_url}/sendMessage", json=payload)
                if resp.status_code == 200:
                    return True

                # If markdown failed due to unescaped characters, retry without parse_mode
                if parse_mode:
                    logger.warning(
                        "telegram_markdown_failed_retrying_plain",
                        extra={"ctx": {"status": resp.status_code, "resp": resp.text[:200]}},
                    )
                    payload.pop("parse_mode", None)
                    resp_plain = await client.post(f"{self.api_url}/sendMessage", json=payload)
                    return resp_plain.status_code == 200

                return False
        except Exception as exc:
            logger.error("telegram_send_failed", extra={"ctx": {"error": str(exc)}})
            return False

    async def send_chat_action(self, chat_id: int | str, action: str = "typing") -> None:
        if not self.token or not self.api_url:
            return
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                await client.post(f"{self.api_url}/sendChatAction", json={"chat_id": chat_id, "action": action})
        except Exception:
            pass

    async def download_file(self, file_id: str) -> tuple[bytes, str]:
        """Fetches the file path from Telegram getFile API and downloads the raw bytes."""
        if not self.token or not self.api_url:
            raise RuntimeError("Telegram bot token is not configured.")

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.get(f"{self.api_url}/getFile", params={"file_id": file_id})
            resp.raise_for_status()
            data = resp.json()
            if not data.get("ok"):
                raise RuntimeError(f"Telegram getFile failed: {data}")

            file_path = data["result"]["file_path"]
            download_url = f"https://api.telegram.org/file/bot{self.token}/{file_path}"
            file_resp = await client.get(download_url)
            file_resp.raise_for_status()
            return file_resp.content, file_path

    async def handle_update(self, update: dict[str, Any], container: Any) -> dict[str, Any]:
        """Processes an incoming Telegram update (from webhook or long polling)."""
        message = update.get("message")
        if not message:
            return {"status": "ignored"}

        chat_id = message["chat"]["id"]
        text = (message.get("text") or message.get("caption") or "").strip()
        user_identifier = str(chat_id)

        # 1. Handle Commands
        if text.startswith("/start"):
            welcome = (
                "👋 *Halo! Selamat datang di Knowly AI Bot!*\n\n"
                "Saya adalah asisten cerdas yang diciptakan oleh *Rayyan Fathan Addani* "
                "untuk membaca, meriset, dan menjawab pertanyaan dari dokumen PDF/Word Anda "
                "dengan sitasi halaman terverifikasi.\n\n"
                "📌 *Cara Penggunaan:*\n"
                "1. Kirimkan berkas PDF atau dokumen langsung ke chat ini.\n"
                "2. Tunggu hingga sistem selesai mengindeks isi dokumen.\n"
                "3. Tanyakan apa saja tentang dokumen tersebut!\n\n"
                "⚙️ *Perintah:* \n"
                "• /docs — Lihat daftar dokumen Anda yang aktif\n"
                "• /reset — Mulai sesi percakapan baru\n"
                "• /help — Petunjuk penggunaan lengkap\n\n"
                "🌐 Website resmi: [knowly-ai.my.id](https://www.knowly-ai.my.id)"
            )
            await self.send_message(chat_id, welcome)
            return {"status": "started"}

        if text.startswith("/help"):
            help_text = (
                "💡 *Bantuan Penggunaan Knowly AI Bot*\n\n"
                "• *Kirim File Dokumen*: Unggah file PDF langsung. Bot akan mengekstrak teks, "
                "membagi potongan konteks (chunks), dan menghitung vektor embedding.\n"
                "• *Tanya Jawab*: Ajukan pertanyaan dalam bahasa Indonesia atau Inggris. "
                "AI akan mencari bagian dokumen yang relevan dan memberikan sitasi nomor halaman.\n"
                "• *Perintah Tersedia*:\n"
                "  - `/start` — Sambutan awal & info fitur\n"
                "  - `/docs` — Daftar dokumen tersimpan\n"
                "  - `/reset` — Bersihkan sesi percakapan\n"
                "  - `/help` — Tampilkan bantuan ini"
            )
            await self.send_message(chat_id, help_text)
            return {"status": "helped"}

        # 2. Creator attribution check
        if text and is_creator_query(text):
            await self.send_message(chat_id, get_creator_response())
            return {"status": "creator_answered"}

        # 3. Handle /docs command
        if text.startswith("/docs"):
            user = get_or_create_bot_user("telegram", user_identifier, container)
            docs, _ = container.repo.list_documents(user.id, query=None, status=None, limit=10, offset=0)
            if not docs:
                await self.send_message(
                    chat_id,
                    "📁 *Dokumen Anda:* Belum ada dokumen yang diunggah.\n"
                    "Kirimkan berkas PDF ke chat ini untuk memulai!",
                )
            else:
                lines = ["📁 *Daftar Dokumen Anda di Knowly AI:*\n"]
                for i, d in enumerate(docs, 1):
                    pages = f"{d.page_count} hal" if d.page_count else "memproses"
                    lines.append(f"{i}. `{d.filename}` ({pages}) — status: *{d.status}*")
                lines.append("\n_Ketik pertanyaan Anda untuk bertanya seputar dokumen terbaru._")
                await self.send_message(chat_id, "\n".join(lines))
            return {"status": "docs_listed"}

        # 4. Handle /reset command
        if text.startswith("/reset"):
            await self.send_message(
                chat_id,
                "🔄 *Sesi Percakapan Direset.*\n"
                "Pertanyaan berikutnya akan mengawali riwayat telaah dokumen yang baru.",
            )
            return {"status": "session_reset"}

        # 5. Handle Document Upload
        document = message.get("document")
        if document:
            file_name = document.get("file_name", "dokumen.pdf")
            file_id = document.get("file_id")

            await self.send_chat_action(chat_id, "upload_document")
            await self.send_message(
                chat_id,
                f"📥 Menerima berkas `{file_name}`. Sedang mengunduh dan menganalisis...",
            )

            try:
                file_bytes, _ = await self.download_file(file_id)
                user = get_or_create_bot_user("telegram", user_identifier, container)
                doc = container.documents.upload(user.id, file_name, file_bytes)
                container.documents.ingest(user.id, doc.id)
                # Create default chat session
                container.chat.create_session(user.id, doc.id, f"Telegram - {file_name}")

                await self.send_message(
                    chat_id,
                    f"✅ Berkas *{file_name}* ({doc.page_count} halaman) berhasil diindeks!\n\n"
                    "Silakan ketik pertanyaan Anda seputar isi materi tersebut.",
                )
                return {"status": "document_indexed", "document_id": str(doc.id)}
            except Exception as exc:
                logger.error("telegram_document_ingestion_failed", extra={"ctx": {"error": str(exc)}})
                await self.send_message(
                    chat_id,
                    f"⚠️ Gagal memproses dokumen `{file_name}`: {exc}.\n"
                    "Pastikan berkas berupa PDF valid yang tidak terkunci password.",
                )
                return {"status": "error", "error": str(exc)}

        # 6. Handle General Question / Text Message
        if text:
            user = get_or_create_bot_user("telegram", user_identifier, container)
            docs, _ = container.repo.list_documents(user.id, query=None, status="ready", limit=1, offset=0)
            if not docs:
                await self.send_message(
                    chat_id,
                    "ℹ️ *Belum ada dokumen yang diunggah.*\n\n"
                    "Silakan kirimkan berkas PDF terlebih dahulu melalui chat ini agar saya dapat "
                    "menjawab pertanyaan Anda berdasarkan rujukan materi dokumen.",
                )
                return {"status": "no_document"}

            latest_doc = docs[0]
            sessions = container.chat.list_sessions(user.id, latest_doc.id, limit=1, offset=0)
            if sessions:
                session = sessions[0]
            else:
                session = container.chat.create_session(user.id, latest_doc.id, f"Telegram - {latest_doc.filename}")

            await self.send_chat_action(chat_id, "typing")

            try:
                _, assistant_msg = container.chat.ask(user.id, session.id, text)
                reply = assistant_msg.content

                if assistant_msg.citations:
                    reply += "\n\n📌 *Sitasi Rujukan:*\n"
                    for c in assistant_msg.citations[:4]:
                        page = c.get("page_number", "-")
                        doc_title = c.get("document_name", latest_doc.filename)
                        reply += f"• Hal. {page} ({doc_title})\n"

                await self.send_message(chat_id, reply)
                return {"status": "answered", "citations_count": len(assistant_msg.citations)}
            except Exception as exc:
                logger.error("telegram_chat_failed", extra={"ctx": {"error": str(exc)}})
                await self.send_message(
                    chat_id,
                    "⚠️ Layanan AI sedang sibuk atau mengalami kendala. Silakan coba kirimkan kembali pertanyaan Anda.",
                )
                return {"status": "error", "error": str(exc)}

        return {"status": "ignored"}

    async def run_polling(self, container: Any, poll_timeout: int = 30) -> None:
        """Runs the bot in Long-Polling mode (ideal for localhost / development)."""
        if not self.token or not self.api_url:
            raise RuntimeError("TELEGRAM_BOT_TOKEN environment variable is not configured.")

        print("🔄 Menghapus webhook lama untuk beralih ke Long Polling...")
        async with httpx.AsyncClient(timeout=15.0) as client:
            await client.post(f"{self.api_url}/deleteWebhook")

        print("🚀 Knowly AI Telegram Bot berjalan dalam mode polling! (Tekan Ctrl+C untuk berhenti)")
        offset = 0
        while True:
            try:
                async with httpx.AsyncClient(timeout=poll_timeout + 10) as client:
                    resp = await client.get(
                        f"{self.api_url}/getUpdates",
                        params={"offset": offset, "timeout": poll_timeout},
                    )
                    if resp.status_code != 200:
                        await asyncio.sleep(2)
                        continue

                    data = resp.json()
                    for update in data.get("result", []):
                        offset = update["update_id"] + 1
                        asyncio.create_task(self.handle_update(update, container))
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.warning("telegram_polling_error", extra={"ctx": {"error": str(exc)}})
                await asyncio.sleep(3)


if __name__ == "__main__":
    from app.core.config import load_settings
    from app.main import build_container

    cfg = load_settings()
    cntr = build_container(cfg)
    bot = TelegramBotService()
    try:
        asyncio.run(bot.run_polling(cntr))
    except KeyboardInterrupt:
        print("\n🛑 Telegram Bot dihentikan.")
