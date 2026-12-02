"""Persistence interface. Every read/write that touches user data takes user_id,
so ownership is enforced at the data layer and not only in route handlers."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta
from typing import Any, Protocol

from app.domain import (
    ApiKey,
    ChatMessage,
    ChatSession,
    ChunkDraft,
    Document,
    RetrievedChunk,
    SubscriptionInvoice,
    UsageRecord,
    User,
)


class Repository(Protocol):
    # users
    def create_user(self, email: str, password_hash: str) -> User:
        """Raises DuplicateEmail if the email is taken."""

    def get_user_by_email(self, email: str) -> User | None: ...
    def get_user(self, user_id: uuid.UUID) -> User | None: ...
    def bump_token_version(self, user_id: uuid.UUID) -> None: ...
    def update_password(self, user_id: uuid.UUID, password_hash: str) -> None:
        """Updates user password and increments token_version to invalidate previous tokens."""
    def delete_user(self, user_id: uuid.UUID) -> list[str]:
        """Deletes user and cascades to all documents, chunks, chats. Returns deleted document storage_keys."""
    def export_user_data(self, user_id: uuid.UUID) -> dict[str, Any]:
        """Gathers all user personal data, documents metadata, chat sessions, and messages."""

    # subscriptions & credits
    def decrement_user_credits(self, user_id: uuid.UUID, amount: int = 1) -> tuple[int, bool]:
        """Atomically deducts user credits. Raises InsufficientCredits if balance < amount. Returns (balance, is_unlimited)."""

    def update_user_subscription(self, user_id: uuid.UUID, tier: str, billing_cycle: str = "monthly") -> User:
        """Updates subscription tier, resets quota, and logs a billing invoice."""

    def get_subscription_invoices(self, user_id: uuid.UUID) -> list[SubscriptionInvoice]: ...
    def refill_user_credits(self, user_id: uuid.UUID, amount: int = 50) -> int: ...

    # usage tracking
    def get_usage_today(self, user_id: uuid.UUID) -> tuple[int, int]:
        """Returns (questions_used_today, uploads_used_this_month)."""

    def increment_question_usage(self, user_id: uuid.UUID) -> int:
        """Increments today's question count. Returns new count."""

    def increment_upload_usage(self, user_id: uuid.UUID) -> int:
        """Increments this month's upload count. Returns new count."""

    # documents
    def create_document(
        self, user_id: uuid.UUID, filename: str, storage_key: str, size_bytes: int
    ) -> Document: ...
    def get_document(self, user_id: uuid.UUID, document_id: uuid.UUID) -> Document | None: ...
    def list_documents(
        self, user_id: uuid.UUID, query: str | None, status: str | None, limit: int, offset: int
    ) -> tuple[list[Document], int]: ...
    def set_document_status(self, document_id: uuid.UUID, status: str) -> None: ...
    def mark_document_failed(self, document_id: uuid.UUID, message: str) -> None: ...
    def complete_ingestion(
        self,
        document_id: uuid.UUID,
        user_id: uuid.UUID,
        page_count: int,
        chunks: list[ChunkDraft],
        embeddings: list[list[float]],
        embedding_model: str,
        embedding_dim: int,
    ) -> None:
        """Atomically replace chunks and set status=ready."""

    def delete_document(self, user_id: uuid.UUID, document_id: uuid.UUID) -> Document | None:
        """Deletes the document, its chunks, and chats about it. Returns the deleted row."""

    def fail_stale_documents(self, older_than: timedelta, message: str) -> int: ...

    # retrieval
    def search_chunks(
        self,
        user_id: uuid.UUID,
        query_embedding: list[float],
        top_k: int,
        document_ids: list[uuid.UUID] | None,
        embedding_model: str,
    ) -> list[RetrievedChunk]: ...

    # chat
    def create_session(self, user_id: uuid.UUID, document_id: uuid.UUID, title: str) -> ChatSession: ...
    def get_session(self, user_id: uuid.UUID, session_id: uuid.UUID) -> ChatSession | None: ...
    def list_sessions(
        self, user_id: uuid.UUID, document_id: uuid.UUID | None, limit: int, offset: int
    ) -> list[ChatSession]: ...
    def update_session_title(self, user_id: uuid.UUID, session_id: uuid.UUID, title: str) -> None: ...
    def add_message(
        self, user_id: uuid.UUID, session_id: uuid.UUID, role: str, content: str,
        citations: list[dict[str, Any]],
    ) -> ChatMessage: ...
    def list_messages(
        self, user_id: uuid.UUID, session_id: uuid.UUID, limit: int, offset: int
    ) -> list[ChatMessage]:
        """Oldest first."""

    def recent_messages(
        self, user_id: uuid.UUID, session_id: uuid.UUID, limit: int
    ) -> list[ChatMessage]:
        """The last `limit` messages, returned oldest first."""

    # api keys
    def create_api_key(
        self,
        user_id: uuid.UUID,
        name: str,
        key_prefix: str,
        key_hash: str,
        expires_at: datetime | None = None,
    ) -> ApiKey: ...
    def list_api_keys(self, user_id: uuid.UUID) -> list[ApiKey]: ...
    def count_active_api_keys(self, user_id: uuid.UUID) -> int: ...
    def get_api_key_by_hash(self, key_hash: str) -> ApiKey | None: ...
    def touch_api_key(self, key_id: uuid.UUID) -> None: ...
    def revoke_api_key(self, user_id: uuid.UUID, key_id: uuid.UUID) -> ApiKey | None: ...


class DuplicateEmail(Exception):
    pass


class InsufficientCredits(Exception):
    pass
