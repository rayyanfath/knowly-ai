"""Plain domain objects shared by services, repositories, and API schemas.

These carry no framework dependencies so the core logic stays unit-testable.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

DOCUMENT_STATUSES = ("uploading", "processing", "ready", "failed")


@dataclass(frozen=True)
class User:
    id: uuid.UUID
    email: str
    password_hash: str
    token_version: int
    created_at: datetime
    tier: str = "free"
    credits_balance: int = 50
    credits_total: int = 50
    subscription_status: str = "active"
    subscription_period_end: datetime | None = None


@dataclass(frozen=True)
class SubscriptionInvoice:
    id: uuid.UUID
    user_id: uuid.UUID
    tier: str
    amount: int
    currency: str
    billing_cycle: str
    status: str
    created_at: datetime


@dataclass(frozen=True)
class UsageRecord:
    id: uuid.UUID
    user_id: uuid.UUID
    date: datetime
    questions_used: int
    uploads_used: int


@dataclass(frozen=True)
class Document:
    id: uuid.UUID
    user_id: uuid.UUID
    filename: str
    storage_key: str
    status: str
    size_bytes: int
    page_count: int | None
    chunk_count: int
    error_message: str | None
    embedding_model: str | None
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class ChunkDraft:
    chunk_index: int
    page_number: int
    content: str


@dataclass(frozen=True)
class RetrievedChunk:
    chunk_id: uuid.UUID
    document_id: uuid.UUID
    document_name: str
    page_number: int
    chunk_index: int
    content: str
    score: float


@dataclass(frozen=True)
class Citation:
    """Built only from trusted retrieval metadata, never from model text."""

    source_id: str  # "S1", "S2", ... as shown to the model in this turn
    chunk_id: str
    document_id: str
    document_name: str
    page_number: int
    snippet: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "source_id": self.source_id,
            "chunk_id": self.chunk_id,
            "document_id": self.document_id,
            "document_name": self.document_name,
            "page_number": self.page_number,
            "snippet": self.snippet,
        }


@dataclass(frozen=True)
class ChatSession:
    id: uuid.UUID
    user_id: uuid.UUID
    document_id: uuid.UUID
    title: str
    created_at: datetime


@dataclass(frozen=True)
class ChatMessage:
    id: uuid.UUID
    session_id: uuid.UUID
    role: str  # "user" | "assistant"
    content: str
    citations: list[dict[str, Any]] = field(default_factory=list)
    created_at: datetime | None = None


@dataclass(frozen=True)
class ApiKey:
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    key_prefix: str
    key_hash: str
    last_used_at: datetime | None
    expires_at: datetime | None
    revoked_at: datetime | None
    created_at: datetime
