"""In-memory test doubles so the whole pipeline runs without Postgres, models, or network."""

from __future__ import annotations

import math
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from app.domain import (
    ApiKey,
    ChatMessage,
    ChatSession,
    ChunkDraft,
    Document,
    RetrievedChunk,
    User,
)
from app.rag.extraction import PageText
from app.rag.types import ExtractionError
from app.services.repository import DuplicateEmail


def _now() -> datetime:
    return datetime.now(timezone.utc)


class InMemoryRepository:
    def __init__(self) -> None:
        self.users: dict[uuid.UUID, User] = {}
        self.documents: dict[uuid.UUID, Document] = {}
        # chunk_id -> (document_id, user_id, draft, embedding)
        self.chunks: dict[uuid.UUID, tuple[uuid.UUID, uuid.UUID, ChunkDraft, list[float]]] = {}
        self.sessions: dict[uuid.UUID, ChatSession] = {}
        self.messages: list[ChatMessage] = []
        self.api_keys: dict[uuid.UUID, ApiKey] = {}

    # users
    def create_user(self, email: str, password_hash: str) -> User:
        if any(u.email == email for u in self.users.values()):
            raise DuplicateEmail()
        user = User(uuid.uuid4(), email, password_hash, 0, _now())
        self.users[user.id] = user
        return user

    def get_user_by_email(self, email: str) -> User | None:
        return next((u for u in self.users.values() if u.email == email), None)

    def get_user(self, user_id: uuid.UUID) -> User | None:
        return self.users.get(user_id)

    def bump_token_version(self, user_id: uuid.UUID) -> None:
        u = self.users[user_id]
        self.users[user_id] = User(u.id, u.email, u.password_hash, u.token_version + 1, u.created_at)

    def update_password(self, user_id: uuid.UUID, password_hash: str) -> None:
        u = self.users[user_id]
        self.users[user_id] = User(u.id, u.email, password_hash, u.token_version + 1, u.created_at)

    # documents
    def create_document(self, user_id, filename, storage_key, size_bytes) -> Document:
        now = _now()
        doc = Document(uuid.uuid4(), user_id, filename, storage_key, "uploading", size_bytes,
                       None, 0, None, None, now, now)
        self.documents[doc.id] = doc
        return doc

    def _replace(self, doc: Document, **changes: Any) -> None:
        data = {**doc.__dict__, **changes, "updated_at": _now()}
        self.documents[doc.id] = Document(**data)

    def get_document(self, user_id, document_id) -> Document | None:
        doc = self.documents.get(document_id)
        return doc if doc and doc.user_id == user_id else None

    def list_documents(self, user_id, query, status, limit, offset):
        items = [d for d in self.documents.values() if d.user_id == user_id]
        if query:
            items = [d for d in items if query.lower() in d.filename.lower()]
        if status:
            items = [d for d in items if d.status == status]
        items.sort(key=lambda d: d.created_at, reverse=True)
        return items[offset : offset + limit], len(items)

    def set_document_status(self, document_id, status) -> None:
        self._replace(self.documents[document_id], status=status)

    def mark_document_failed(self, document_id, message) -> None:
        self._replace(self.documents[document_id], status="failed", error_message=message)

    def complete_ingestion(self, document_id, user_id, page_count, chunks, embeddings,
                           embedding_model, embedding_dim) -> None:
        for cid in [c for c, v in self.chunks.items() if v[0] == document_id]:
            del self.chunks[cid]
        for draft, vec in zip(chunks, embeddings):
            self.chunks[uuid.uuid4()] = (document_id, user_id, draft, vec)
        self._replace(self.documents[document_id], status="ready", page_count=page_count,
                      chunk_count=len(chunks), embedding_model=embedding_model, error_message=None)

    def delete_document(self, user_id, document_id) -> Document | None:
        doc = self.get_document(user_id, document_id)
        if doc is None:
            return None
        del self.documents[document_id]
        for cid in [c for c, v in self.chunks.items() if v[0] == document_id]:
            del self.chunks[cid]
        for sid in [s for s, sess in self.sessions.items() if sess.document_id == document_id]:
            del self.sessions[sid]
            self.messages = [m for m in self.messages if m.session_id != sid]
        return doc

    def fail_stale_documents(self, older_than: timedelta, message: str) -> int:
        cutoff = _now() - older_than
        stale = [d for d in self.documents.values()
                 if d.status in ("uploading", "processing") and d.updated_at < cutoff]
        for d in stale:
            self._replace(d, status="failed", error_message=message)
        return len(stale)

    # retrieval
    def search_chunks(self, user_id, query_embedding, top_k, document_ids, embedding_model):
        scored: list[tuple[float, uuid.UUID]] = []
        for cid, (doc_id, owner, draft, vec) in self.chunks.items():
            doc = self.documents.get(doc_id)
            if owner != user_id or doc is None or doc.user_id != user_id:
                continue
            if doc.status != "ready" or doc.embedding_model != embedding_model:
                continue
            if document_ids is not None and doc_id not in document_ids:
                continue
            dot = sum(a * b for a, b in zip(query_embedding, vec))
            scored.append((dot, cid))
        scored.sort(key=lambda t: (-t[0], str(t[1])))
        out = []
        for score, cid in scored[:top_k]:
            doc_id, _, draft, _ = self.chunks[cid]
            out.append(RetrievedChunk(cid, doc_id, self.documents[doc_id].filename,
                                      draft.page_number, draft.chunk_index, draft.content, score))
        return out

    # chat
    def create_session(self, user_id, document_id, title) -> ChatSession:
        s = ChatSession(uuid.uuid4(), user_id, document_id, title, _now())
        self.sessions[s.id] = s
        return s

    def get_session(self, user_id, session_id) -> ChatSession | None:
        s = self.sessions.get(session_id)
        return s if s and s.user_id == user_id else None

    def list_sessions(self, user_id, document_id, limit, offset):
        items = [s for s in self.sessions.values()
                 if s.user_id == user_id and (document_id is None or s.document_id == document_id)]
        items.sort(key=lambda s: s.created_at, reverse=True)
        return items[offset : offset + limit]

    def update_session_title(self, user_id, session_id, title) -> None:
        s = self.get_session(user_id, session_id)
        if s:
            self.sessions[session_id] = ChatSession(s.id, s.user_id, s.document_id, title, s.created_at)

    def add_message(self, user_id, session_id, role, content, citations) -> ChatMessage:
        assert self.get_session(user_id, session_id) is not None
        m = ChatMessage(uuid.uuid4(), session_id, role, content, list(citations), _now())
        self.messages.append(m)
        return m

    def list_messages(self, user_id, session_id, limit, offset):
        if self.get_session(user_id, session_id) is None:
            return []
        return [m for m in self.messages if m.session_id == session_id][offset : offset + limit]

    def recent_messages(self, user_id, session_id, limit):
        if self.get_session(user_id, session_id) is None:
            return []
        return [m for m in self.messages if m.session_id == session_id][-limit:]

    # api keys
    def create_api_key(
        self,
        user_id: uuid.UUID,
        name: str,
        key_prefix: str,
        key_hash: str,
        expires_at: datetime | None = None,
    ) -> ApiKey:
        record = ApiKey(
            id=uuid.uuid4(),
            user_id=user_id,
            name=name,
            key_prefix=key_prefix,
            key_hash=key_hash,
            last_used_at=None,
            expires_at=expires_at,
            revoked_at=None,
            created_at=_now(),
        )
        self.api_keys[record.id] = record
        return record

    def list_api_keys(self, user_id: uuid.UUID) -> list[ApiKey]:
        items = [k for k in self.api_keys.values() if k.user_id == user_id]
        items.sort(key=lambda k: k.created_at, reverse=True)
        return items

    def count_active_api_keys(self, user_id: uuid.UUID) -> int:
        now = _now()
        return sum(
            1
            for k in self.api_keys.values()
            if k.user_id == user_id
            and k.revoked_at is None
            and (k.expires_at is None or k.expires_at > now)
        )

    def get_api_key_by_hash(self, key_hash: str) -> ApiKey | None:
        return next((k for k in self.api_keys.values() if k.key_hash == key_hash), None)

    def touch_api_key(self, key_id: uuid.UUID) -> None:
        k = self.api_keys.get(key_id)
        if k:
            self.api_keys[key_id] = ApiKey(
                k.id, k.user_id, k.name, k.key_prefix, k.key_hash, _now(), k.expires_at, k.revoked_at, k.created_at
            )

    def revoke_api_key(self, user_id: uuid.UUID, key_id: uuid.UUID) -> ApiKey | None:
        k = self.api_keys.get(key_id)
        if k is None or k.user_id != user_id or k.revoked_at is not None:
            return None
        revoked = ApiKey(
            k.id, k.user_id, k.name, k.key_prefix, k.key_hash, k.last_used_at, k.expires_at, _now(), k.created_at
        )
        self.api_keys[key_id] = revoked
        return revoked


class InMemoryStorage:
    def __init__(self) -> None:
        self.files: dict[str, bytes] = {}

    def save(self, key: str, data: bytes) -> None:
        self.files[key] = data

    def load(self, key: str) -> bytes:
        if key not in self.files:
            raise FileNotFoundError(key)
        return self.files[key]

    def delete(self, key: str) -> None:
        self.files.pop(key, None)


class FakeExtractor:
    """Reads a simple fake 'PDF': bytes starting with %PDF- and pages separated by \\f."""

    def extract(self, data: bytes, max_pages: int) -> list[PageText]:
        text = data.decode("utf-8", errors="replace")
        pages = text.split("\f")
        if len(pages) > max_pages:
            raise ExtractionError(f"Dokumen memiliki {len(pages)} halaman; batas maksimum {max_pages}.")
        result = [PageText(i + 1, p.replace("%PDF-1.7", "", 1)) for i, p in enumerate(pages)]
        if sum(len(p.text.strip()) for p in result) < 20:
            raise ExtractionError("Tidak ada teks yang dapat diekstrak.")
        return result


class FakeLLM:
    """Scripted LLM. `responder(system, user)` returns the text; calls are recorded."""

    def __init__(self, responder=None) -> None:
        self.calls: list[tuple[str, str]] = []
        self.responder = responder or (lambda system, user: "Jawaban. [S1]")

    def complete(self, system: str, user: Any, model: str | None = None) -> str:
        self.calls.append((system, str(user)))
        result = self.responder(system, user)
        if isinstance(result, Exception):
            raise result
        return result

    def complete_vision(
        self, system: str, prompt: str, image_bytes: bytes, mime_type: str = "image/png", model: str | None = None
    ) -> str:
        return self.complete(system, prompt, model=model)


def fake_pdf(*pages: str) -> bytes:
    return ("%PDF-1.7" + "\f".join(pages)).encode("utf-8")
