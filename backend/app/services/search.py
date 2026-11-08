from __future__ import annotations

import uuid

from app.core.errors import NotFound, UpstreamError
from app.domain import RetrievedChunk
from app.rag.embeddings import Embedder
from app.rag.types import EmbeddingError, RagConfig
from app.services.repository import Repository


class SearchService:
    def __init__(self, repo: Repository, embedder: Embedder, config: RagConfig) -> None:
        self._repo = repo
        self._embedder = embedder
        self._cfg = config

    def semantic_search(
        self, user_id: uuid.UUID, query: str, document_id: uuid.UUID | None, limit: int
    ) -> list[RetrievedChunk]:
        document_ids: list[uuid.UUID] | None = None
        if document_id is not None:
            if self._repo.get_document(user_id, document_id) is None:
                raise NotFound("Dokumen tidak ditemukan.")
            document_ids = [document_id]
        try:
            vector = self._embedder.embed_query(query)
        except EmbeddingError:
            raise UpstreamError("Layanan embedding sedang tidak tersedia.") from None
        results = self._repo.search_chunks(
            user_id, vector, min(limit, 20), document_ids, self._embedder.model_name
        )
        floor = self._cfg.min_relevance
        return [r for r in results if floor is None or r.score >= floor]
