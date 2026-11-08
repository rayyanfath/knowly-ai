"""RAG configuration and error types. No third-party imports."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class RagConfig:
    max_upload_bytes: int = 20 * 1024 * 1024
    max_pages: int = 300
    chunk_size_tokens: int = 600
    chunk_overlap_tokens: int = 100
    top_k: int = 5
    min_relevance: float | None = None
    history_messages: int = 6


class ExtractionError(Exception):
    """The PDF is invalid, unreadable, too large, or has no extractable text.

    The message is safe to show to the user.
    """


class EmbeddingError(Exception):
    """The embedding provider failed or returned unusable vectors."""


class LLMError(Exception):
    """The LLM provider failed (after bounded retries)."""
