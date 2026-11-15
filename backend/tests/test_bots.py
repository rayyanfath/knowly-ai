"""Tests for Knowly AI Telegram & WhatsApp Bots."""

from __future__ import annotations

import asyncio
import uuid
from unittest.mock import AsyncMock, patch

import pytest

from app.api.deps import Container
from app.bots.common import CREATOR_NAME, get_creator_response, is_creator_query
from app.bots.telegram_bot import TelegramBotService
from app.bots.whatsapp_bot import WhatsAppBotService
from app.core.config import Settings
from app.core.rate_limit import SlidingWindowLimiter
from app.rag.embeddings import HashingEmbedder
from app.rag.types import RagConfig
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.documents import DocumentService
from app.services.search import SearchService
from tests.fakes import FakeExtractor, FakeLLM, InMemoryRepository, InMemoryStorage, fake_pdf

CFG = RagConfig(
    max_upload_bytes=100_000,
    max_pages=10,
    chunk_size_tokens=50,
    chunk_overlap_tokens=10,
    top_k=3,
    history_messages=4,
)


class BotTestContainer:
    def __init__(self, llm_responder=None):
        self.repo = InMemoryRepository()
        self.storage = InMemoryStorage()
        self.embedder = HashingEmbedder(384)
        self.llm = FakeLLM(llm_responder or (lambda s, u: "Ini adalah jawaban dari dokumen. [S1]"))
        self.documents = DocumentService(self.repo, self.storage, self.embedder, FakeExtractor(), CFG)
        self.chat = ChatService(self.repo, self.embedder, self.llm, CFG)
        self.search = SearchService(self.repo, self.embedder, CFG)
        self.auth = AuthService(self.repo, "test_secret_32_chars_long_key_1234", 60)
        self.limiter = SlidingWindowLimiter()
        self.settings = Settings(jwt_secret="test_secret_32_chars_long_key_1234", database_url="sqlite:///:memory:")


@pytest.fixture
def container():
    return BotTestContainer()


# 1. Creator Attribution Tests
def test_creator_query_recognition():
    assert is_creator_query("siapa yang buat bot ini?")
    assert is_creator_query("siapa pencipta knowly?")
    assert is_creator_query("who created this bot?")
    assert is_creator_query("siapa pembuatmu?")
    assert not is_creator_query("apa isi dokumen modul 1?")
    assert CREATOR_NAME in get_creator_response()


# 2. Telegram Bot Tests
def test_telegram_start_command(container):
    async def run():
        bot = TelegramBotService(token="fake_token")
        with patch.object(bot, "send_message", new_callable=AsyncMock) as mock_send:
            mock_send.return_value = True
            update = {"message": {"chat": {"id": 12345}, "text": "/start"}}
            res = await bot.handle_update(update, container)
            assert res["status"] == "started"
            mock_send.assert_called_once()
            sent_text = mock_send.call_args[0][1]
            assert "Selamat datang di Knowly AI Bot" in sent_text
            assert CREATOR_NAME in sent_text

    asyncio.run(run())


def test_telegram_creator_query(container):
    async def run():
        bot = TelegramBotService(token="fake_token")
        with patch.object(bot, "send_message", new_callable=AsyncMock) as mock_send:
            mock_send.return_value = True
            update = {"message": {"chat": {"id": 12345}, "text": "Siapa yang membuat bot ini?"}}
            res = await bot.handle_update(update, container)
            assert res["status"] == "creator_answered"
            mock_send.assert_called_once()
            assert CREATOR_NAME in mock_send.call_args[0][1]

    asyncio.run(run())


def test_telegram_docs_command_empty(container):
    async def run():
        bot = TelegramBotService(token="fake_token")
        with patch.object(bot, "send_message", new_callable=AsyncMock) as mock_send:
            mock_send.return_value = True
            update = {"message": {"chat": {"id": 99999}, "text": "/docs"}}
            res = await bot.handle_update(update, container)
            assert res["status"] == "docs_listed"
            assert "Belum ada dokumen" in mock_send.call_args[0][1]

    asyncio.run(run())


def test_telegram_document_upload_and_ask_flow(container):
    async def run():
        bot = TelegramBotService(token="fake_token")
        fake_doc_bytes = fake_pdf("Halaman 1: Knowly AI adalah sistem RAG pintar dengan sitasi halaman.")

        with patch.object(bot, "send_message", new_callable=AsyncMock) as mock_send, \
             patch.object(bot, "send_chat_action", new_callable=AsyncMock), \
             patch.object(bot, "download_file", new_callable=AsyncMock) as mock_dl:

            mock_send.return_value = True
            mock_dl.return_value = (fake_doc_bytes, "panduan.pdf")

            # 1. Upload document
            upload_update = {
                "message": {
                    "chat": {"id": 555},
                    "document": {"file_id": "file_abc", "file_name": "panduan.pdf", "file_size": 1024},
                }
            }
            res_upload = await bot.handle_update(upload_update, container)
            assert res_upload["status"] == "document_indexed"

            # 2. Ask question
            question_update = {
                "message": {
                    "chat": {"id": 555},
                    "text": "Apa itu Knowly AI?",
                }
            }
            res_ask = await bot.handle_update(question_update, container)
            assert res_ask["status"] == "answered"
            assert mock_send.call_count >= 2

    asyncio.run(run())


# 3. WhatsApp Bot Tests
def test_whatsapp_webhook_verification():
    bot = WhatsAppBotService()
    bot.verify_token = "my_secret_verify"

    # Valid subscription
    challenge = bot.verify_webhook("subscribe", "my_secret_verify", "challenge_12345")
    assert challenge == "challenge_12345"

    # Invalid token
    assert bot.verify_webhook("subscribe", "wrong_token", "challenge_12345") is None


def test_whatsapp_creator_query(container):
    async def run():
        bot = WhatsAppBotService()
        bot.token = "fake_wa_token"
        bot.phone_id = "123456789"

        with patch.object(bot, "send_text_message", new_callable=AsyncMock) as mock_send:
            mock_send.return_value = True
            payload = {
                "entry": [
                    {
                        "changes": [
                            {
                                "value": {
                                    "messages": [
                                        {
                                            "from": "6281234567890",
                                            "type": "text",
                                            "text": {"body": "Siapa pencipta kamu?"},
                                        }
                                    ]
                                }
                            }
                        ]
                    }
                ]
            }
            res = await bot.handle_webhook_payload(payload, container)
            assert res["status"] == "processed"
            mock_send.assert_called_once()
            assert "6281234567890" == mock_send.call_args[0][0]
            assert CREATOR_NAME in mock_send.call_args[0][1]

    asyncio.run(run())


def test_whatsapp_document_upload_and_ask_flow(container):
    async def run():
        bot = WhatsAppBotService()
        bot.token = "fake_wa_token"
        bot.phone_id = "123456789"
        fake_doc_bytes = fake_pdf("Halaman 1: Dokumen bisnis PT Knowly Solusi Cerdas.")

        with patch.object(bot, "send_text_message", new_callable=AsyncMock) as mock_send, \
             patch.object(bot, "download_media", new_callable=AsyncMock) as mock_dl:

            mock_send.return_value = True
            mock_dl.return_value = fake_doc_bytes

            # 1. Document upload
            doc_payload = {
                "entry": [
                    {
                        "changes": [
                            {
                                "value": {
                                    "messages": [
                                        {
                                            "from": "6289999999999",
                                            "type": "document",
                                            "document": {
                                                "id": "media_987",
                                                "filename": "laporan.pdf",
                                            },
                                        }
                                    ]
                                }
                            }
                        ]
                    }
                ]
            }
            res_doc = await bot.handle_webhook_payload(doc_payload, container)
            assert res_doc["status"] == "processed"

            # 2. Text question
            text_payload = {
                "entry": [
                    {
                        "changes": [
                            {
                                "value": {
                                    "messages": [
                                        {
                                            "from": "6289999999999",
                                            "type": "text",
                                            "text": {"body": "Jelaskan isi laporan ini"},
                                        }
                                    ]
                                }
                            }
                        ]
                    }
                ]
            }
            res_text = await bot.handle_webhook_payload(text_payload, container)
            assert res_text["status"] == "processed"
            assert mock_send.call_count >= 2

    asyncio.run(run())
