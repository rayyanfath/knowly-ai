from __future__ import annotations

import time
import uuid

from app.core.errors import Conflict, NotFound, UpstreamError
from app.domain import ChatMessage, ChatSession, RetrievedChunk
from app.rag.answering import Answer, answer_question
from app.rag.embeddings import Embedder
from app.rag.llm import LLMClient
from app.rag.types import EmbeddingError, LLMError, RagConfig
from app.services.repository import Repository

DEFAULT_TITLE = "Percakapan baru"
UPSTREAM_MESSAGE = "Layanan AI sedang tidak dapat dihubungi. Pertanyaan Anda tidak hilang — coba kirim lagi."

# 228. P1 Cache hasil untuk dokumen & pertanyaan yang sama (TTL: 5 menit)
_ANSWER_CACHE: dict[tuple[uuid.UUID, str, str | None], tuple[Answer, float]] = {}
_CACHE_TTL = 300.0  # 5 minutes
_MAX_CACHE = 500

AGENT_MODEL_MAP: dict[str, str] = {
    # Web IDs - mapped to verified working 9router models
    "gpt-6-luna": "claude-combobasah",
    "gpt-5.6": "mantap",
    "claude-3.5": "ag/gemini-3.8-flash",
    "local-minilm": "ag/gemini-3.8-flash-low",
    # Website display names and short aliases
    "knowly-4.3 q-jel": "claude-combobasah",
    "q-jel": "claude-combobasah",
    "qjel": "claude-combobasah",
    "knowly-3.1 gp": "mantap",
    "gp": "mantap",
    "knowly 2.5": "ag/gemini-3.8-flash",
    "knowly-2.5": "ag/gemini-3.8-flash",
    "knowly minilm": "ag/gemini-3.8-flash-low",
    "minilm": "ag/gemini-3.8-flash-low",
}


class ChatService:
    def __init__(self, repo: Repository, embedder: Embedder, llm: LLMClient, config: RagConfig) -> None:
        self._repo = repo
        self._embedder = embedder
        self._llm = llm
        self._cfg = config

    def create_session(
        self, user_id: uuid.UUID, document_id: uuid.UUID, title: str | None
    ) -> ChatSession:
        doc = self._repo.get_document(user_id, document_id)
        if doc is None:
            raise NotFound("Dokumen tidak ditemukan.")
        if doc.status != "ready":
            raise Conflict("Dokumen belum siap. Tunggu hingga statusnya 'ready'.")
        return self._repo.create_session(user_id, document_id, (title or DEFAULT_TITLE).strip()[:120])

    def list_sessions(
        self, user_id: uuid.UUID, document_id: uuid.UUID | None, limit: int, offset: int
    ) -> list[ChatSession]:
        return self._repo.list_sessions(user_id, document_id, limit, offset)

    def list_messages(
        self, user_id: uuid.UUID, session_id: uuid.UUID, limit: int, offset: int
    ) -> list[ChatMessage]:
        self._require_session(user_id, session_id)
        return self._repo.list_messages(user_id, session_id, limit, offset)

    def ask(
        self,
        user_id: uuid.UUID,
        session_id: uuid.UUID,
        question: str,
        agent_id: str | None = None,
        lang: str | None = None,
    ) -> tuple[ChatMessage, ChatMessage]:
        session = self._require_session(user_id, session_id)
        doc = self._repo.get_document(user_id, session.document_id)
        if doc is None:
            raise NotFound("Dokumen untuk percakapan ini sudah tidak ada.")
        if doc.status != "ready" or not doc.embedding_model:
            raise Conflict("Dokumen belum siap digunakan.")
        if doc.embedding_model != self._embedder.model_name:
            # Vectors from different models are not comparable; never mix them silently.
            raise Conflict(
                "Dokumen diindeks dengan model embedding yang berbeda. Hapus dan unggah ulang dokumen ini."
            )

        history = [
            (m.role, m.content)
            for m in self._repo.recent_messages(user_id, session_id, self._cfg.history_messages)
        ] if self._cfg.history_messages > 0 else []

        try:
            query_vec = self._embedder.embed_query(question)
        except EmbeddingError:
            raise UpstreamError(UPSTREAM_MESSAGE) from None

        chunks: list[RetrievedChunk] = self._repo.search_chunks(
            user_id, query_vec, self._cfg.top_k, [doc.id], doc.embedding_model
        )

        target_model: str | None = None
        if agent_id:
            cleaned = agent_id.strip()
            target_model = AGENT_MODEL_MAP.get(cleaned.lower()) or (cleaned if "/" in cleaned else None)

        # 228. Check cache for identical (document, question, model) within TTL
        cache_key = (doc.id, question.strip().lower(), target_model)
        now = time.time()
        cached = _ANSWER_CACHE.get(cache_key)

        if cached and (now - cached[1]) < _CACHE_TTL:
            answer = cached[0]
        else:
            try:
                answer = answer_question(
                    question, chunks, self._llm, history, self._cfg.min_relevance, model=target_model, lang=lang
                )
                if len(_ANSWER_CACHE) > _MAX_CACHE:
                    _ANSWER_CACHE.clear()
                _ANSWER_CACHE[cache_key] = (answer, now)
            except LLMError:
                # Nothing is persisted for a failed turn, so the user can simply retry.
                raise UpstreamError(UPSTREAM_MESSAGE) from None

        user_msg = self._repo.add_message(user_id, session_id, "user", question, [])
        assistant_msg = self._repo.add_message(
            user_id, session_id, "assistant", answer.content, [c.to_dict() for c in answer.citations]
        )
        if session.title == DEFAULT_TITLE:
            self._repo.update_session_title(user_id, session_id, question.strip()[:60])
        return user_msg, assistant_msg

    def _require_session(self, user_id: uuid.UUID, session_id: uuid.UUID) -> ChatSession:
        session = self._repo.get_session(user_id, session_id)
        if session is None:
            raise NotFound("Sesi percakapan tidak ditemukan.")
        return session
