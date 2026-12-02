"""PostgreSQL + pgvector implementation of the Repository interface.

All statements are parameterized. Every user-data query filters by user_id.
"""

from __future__ import annotations

import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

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
from app.services.repository import DuplicateEmail, InsufficientCredits

_USER_COLS = (
    "id, email, password_hash, token_version, created_at, tier, "
    "credits_balance, credits_total, subscription_status, subscription_period_end"
)

_DOC_COLS = (
    "id, user_id, filename, storage_key, status, size_bytes, page_count, chunk_count, "
    "error_message, embedding_model, created_at, updated_at"
)

_API_KEY_COLS = (
    "id, user_id, name, key_prefix, key_hash, last_used_at, expires_at, revoked_at, created_at"
)


def _vec(embedding: list[float]) -> str:
    return "[" + ",".join(f"{x:.8f}" for x in embedding) + "]"


def _escape_like(text: str) -> str:
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _user(r: dict[str, Any]) -> User:
    return User(
        id=r["id"],
        email=r["email"],
        password_hash=r["password_hash"],
        token_version=r["token_version"],
        created_at=r["created_at"],
        tier=r.get("tier") or "free",
        credits_balance=r.get("credits_balance") if r.get("credits_balance") is not None else 50,
        credits_total=r.get("credits_total") if r.get("credits_total") is not None else 50,
        subscription_status=r.get("subscription_status") or "active",
        subscription_period_end=r.get("subscription_period_end"),
    )


def _invoice(r: dict[str, Any]) -> SubscriptionInvoice:
    return SubscriptionInvoice(
        id=r["id"],
        user_id=r["user_id"],
        tier=r["tier"],
        amount=r["amount"],
        currency=r.get("currency") or "IDR",
        billing_cycle=r.get("billing_cycle") or "monthly",
        status=r.get("status") or "paid",
        created_at=r["created_at"],
    )


def _doc(r: dict[str, Any]) -> Document:
    return Document(
        id=r["id"], user_id=r["user_id"], filename=r["filename"], storage_key=r["storage_key"],
        status=r["status"], size_bytes=r["size_bytes"], page_count=r["page_count"],
        chunk_count=r["chunk_count"], error_message=r["error_message"],
        embedding_model=r["embedding_model"], created_at=r["created_at"], updated_at=r["updated_at"],
    )


def _session(r: dict[str, Any]) -> ChatSession:
    return ChatSession(r["id"], r["user_id"], r["document_id"], r["title"], r["created_at"])


def _message(r: dict[str, Any]) -> ChatMessage:
    return ChatMessage(r["id"], r["session_id"], r["role"], r["content"], r["citations"], r["created_at"])


def _api_key(r: dict[str, Any]) -> ApiKey:
    return ApiKey(
        id=r["id"],
        user_id=r["user_id"],
        name=r["name"],
        key_prefix=r["key_prefix"],
        key_hash=r["key_hash"],
        last_used_at=r["last_used_at"],
        expires_at=r["expires_at"],
        revoked_at=r["revoked_at"],
        created_at=r["created_at"],
    )


class PostgresRepository:
    def __init__(self, database_url: str, max_pool_size: int = 10) -> None:
        self._pool = ConnectionPool(
            database_url,
            min_size=1,
            max_size=max_pool_size,
            kwargs={"row_factory": dict_row},
            open=True,
        )

    def close(self) -> None:
        self._pool.close()

    def ping(self) -> None:
        with self._pool.connection() as conn:
            conn.execute("SELECT 1")

    # ---- users ----
    def create_user(self, email: str, password_hash: str) -> User:
        try:
            with self._pool.connection() as conn:
                row = conn.execute(
                    f"INSERT INTO users (email, password_hash) VALUES (%s, %s) RETURNING {_USER_COLS}",
                    (email, password_hash),
                ).fetchone()
        except psycopg.errors.UniqueViolation:
            raise DuplicateEmail() from None
        assert row is not None
        return _user(row)

    def get_user_by_email(self, email: str) -> User | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"SELECT {_USER_COLS} FROM users WHERE email = %s",
                (email,),
            ).fetchone()
        return _user(row) if row else None

    def get_user(self, user_id: uuid.UUID) -> User | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"SELECT {_USER_COLS} FROM users WHERE id = %s",
                (user_id,),
            ).fetchone()
        return _user(row) if row else None

    def bump_token_version(self, user_id: uuid.UUID) -> None:
        with self._pool.connection() as conn:
            conn.execute("UPDATE users SET token_version = token_version + 1 WHERE id = %s", (user_id,))

    def update_password(self, user_id: uuid.UUID, password_hash: str) -> None:
        with self._pool.connection() as conn:
            conn.execute(
                "UPDATE users SET password_hash = %s, token_version = token_version + 1 WHERE id = %s",
                (password_hash, user_id),
            )

    def delete_user(self, user_id: uuid.UUID) -> list[str]:
        """Deletes user and cascades to all documents, chunks, chats. Returns deleted document storage_keys."""
        with self._pool.connection() as conn:
            with conn.transaction():
                rows = conn.execute(
                    "SELECT storage_key FROM documents WHERE user_id = %s",
                    (user_id,),
                ).fetchall()
                keys = [r["storage_key"] for r in rows]
                conn.execute("DELETE FROM users WHERE id = %s", (user_id,))
                return keys

    def export_user_data(self, user_id: uuid.UUID) -> dict[str, Any]:
        """Gathers all user personal data, documents metadata, chat sessions, and messages."""
        with self._pool.connection() as conn:
            user_row = conn.execute(
                f"SELECT {_USER_COLS} FROM users WHERE id = %s",
                (user_id,),
            ).fetchone()
            if not user_row:
                return {}

            docs = conn.execute(
                f"SELECT {_DOC_COLS} FROM documents WHERE user_id = %s ORDER BY created_at DESC",
                (user_id,),
            ).fetchall()

            sessions = conn.execute(
                "SELECT id, user_id, document_id, title, created_at FROM chat_sessions WHERE user_id = %s ORDER BY created_at DESC",
                (user_id,),
            ).fetchall()

            chats_data = []
            for s in sessions:
                msgs = conn.execute(
                    "SELECT id, session_id, role, content, citations, created_at FROM chat_messages WHERE session_id = %s ORDER BY seq ASC",
                    (s["id"],),
                ).fetchall()
                chats_data.append({
                    "session_id": str(s["id"]),
                    "document_id": str(s["document_id"]),
                    "title": s["title"],
                    "created_at": s["created_at"].isoformat() if s["created_at"] else None,
                    "messages": [
                        {
                            "id": str(m["id"]),
                            "role": m["role"],
                            "content": m["content"],
                            "citations": m["citations"],
                            "created_at": m["created_at"].isoformat() if m["created_at"] else None,
                        }
                        for m in msgs
                    ],
                })

            return {
                "user": {
                    "id": str(user_row["id"]),
                    "email": user_row["email"],
                    "tier": user_row.get("tier", "free"),
                    "credits": user_row.get("credits_balance", 0),
                    "created_at": user_row["created_at"].isoformat() if user_row["created_at"] else None,
                },
                "documents": [
                    {
                        "id": str(d["id"]),
                        "filename": d["filename"],
                        "size_bytes": d["size_bytes"],
                        "page_count": d.get("page_count"),
                        "chunk_count": d.get("chunk_count", 0),
                        "status": d["status"],
                        "created_at": d["created_at"].isoformat() if d["created_at"] else None,
                    }
                    for d in docs
                ],
                "conversations": chats_data,
                "exported_at": datetime.now(timezone.utc).isoformat(),
            }

    # ---- subscriptions & credits ----
    def decrement_user_credits(self, user_id: uuid.UUID, amount: int = 1) -> tuple[int, bool]:
        """Atomically deducts user credits. Raises InsufficientCredits if balance < amount. Returns (balance, is_unlimited)."""
        with self._pool.connection() as conn:
            with conn.transaction():
                row = conn.execute(
                    "SELECT tier, credits_balance FROM users WHERE id = %s FOR UPDATE",
                    (user_id,),
                ).fetchone()
                if not row:
                    raise InsufficientCredits("Akun pengguna tidak ditemukan.")

                tier = row.get("tier") or "free"
                promo_free = os.getenv("PROMO_FREE_MODE", "true").lower() in ("true", "1", "yes")
                if tier == "unlimited" or promo_free:
                    return -1, True

                balance = row.get("credits_balance", 0)
                if balance < amount:
                    raise InsufficientCredits(
                        f"Kredit AI tidak mencukupi ({balance} kredit tersisa, butuh {amount}). "
                        f"Silakan upgrade ke Pro atau Unlimited."
                    )

                upd = conn.execute(
                    "UPDATE users SET credits_balance = credits_balance - %s WHERE id = %s RETURNING credits_balance",
                    (amount, user_id),
                ).fetchone()
                assert upd is not None
                return int(upd["credits_balance"]), False

    def update_user_subscription(self, user_id: uuid.UUID, tier: str, billing_cycle: str = "monthly") -> User:
        """Updates subscription tier, sets quota, and logs a billing invoice."""
        tier = tier.lower()
        if tier not in ("free", "pro", "unlimited"):
            raise ValueError(f"Tier '{tier}' tidak valid. Pilihan: free, pro, unlimited.")

        cycle = billing_cycle.lower()
        if cycle not in ("monthly", "yearly"):
            cycle = "monthly"

        if tier == "free":
            credits_total = 50
            credits_balance = 50
            amount = 0
            days = 30
        elif tier == "pro":
            credits_total = 500
            credits_balance = 500
            amount = 99000 if cycle == "monthly" else 890000
            days = 30 if cycle == "monthly" else 365
        else:  # unlimited
            credits_total = 999999
            credits_balance = 999999
            amount = 249000 if cycle == "monthly" else 2290000
            days = 30 if cycle == "monthly" else 365

        with self._pool.connection() as conn:
            with conn.transaction():
                # Record billing invoice
                conn.execute(
                    "INSERT INTO subscription_invoices (user_id, tier, amount, currency, billing_cycle, status) "
                    "VALUES (%s, %s, %s, 'IDR', %s, 'paid')",
                    (user_id, tier, amount, cycle),
                )
                # Update user record
                row = conn.execute(
                    f"UPDATE users SET "
                    f"tier = %s, "
                    f"credits_total = %s, "
                    f"credits_balance = %s, "
                    f"subscription_status = 'active', "
                    f"subscription_period_end = now() + (%s * interval '1 day') "
                    f"WHERE id = %s RETURNING {_USER_COLS}",
                    (tier, credits_total, credits_balance, days, user_id),
                ).fetchone()
                assert row is not None
                return _user(row)

    def get_subscription_invoices(self, user_id: uuid.UUID) -> list[SubscriptionInvoice]:
        with self._pool.connection() as conn:
            rows = conn.execute(
                "SELECT id, user_id, tier, amount, currency, billing_cycle, status, created_at "
                "FROM subscription_invoices WHERE user_id = %s ORDER BY created_at DESC LIMIT 20",
                (user_id,),
            ).fetchall()
        return [_invoice(r) for r in rows]

    def refill_user_credits(self, user_id: uuid.UUID, amount: int = 50) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                "UPDATE users SET credits_balance = LEAST(credits_total, credits_balance + %s) "
                "WHERE id = %s RETURNING credits_balance",
                (amount, user_id),
            ).fetchone()
            return int(row["credits_balance"]) if row else 0

    # ---- usage tracking ----
    def get_usage_today(self, user_id: uuid.UUID) -> tuple[int, int]:
        """Returns (questions_used_today, uploads_used_this_month)."""
        with self._pool.connection() as conn:
            # Questions today
            row_q = conn.execute(
                "SELECT COALESCE(questions_used, 0) AS q FROM usage_tracking "
                "WHERE user_id = %s AND date = CURRENT_DATE",
                (user_id,),
            ).fetchone()
            questions_today = int(row_q["q"]) if row_q else 0

            # Uploads this month
            row_u = conn.execute(
                "SELECT COALESCE(SUM(uploads_used), 0) AS u FROM usage_tracking "
                "WHERE user_id = %s AND date >= date_trunc('month', CURRENT_DATE)",
                (user_id,),
            ).fetchone()
            uploads_month = int(row_u["u"]) if row_u else 0

        return questions_today, uploads_month

    def increment_question_usage(self, user_id: uuid.UUID) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO usage_tracking (user_id, date, questions_used) "
                "VALUES (%s, CURRENT_DATE, 1) "
                "ON CONFLICT (user_id, date) DO UPDATE SET questions_used = usage_tracking.questions_used + 1 "
                "RETURNING questions_used",
                (user_id,),
            ).fetchone()
            return int(row["questions_used"]) if row else 1

    def increment_upload_usage(self, user_id: uuid.UUID) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO usage_tracking (user_id, date, uploads_used) "
                "VALUES (%s, CURRENT_DATE, 1) "
                "ON CONFLICT (user_id, date) DO UPDATE SET uploads_used = usage_tracking.uploads_used + 1 "
                "RETURNING uploads_used",
                (user_id,),
            ).fetchone()
            return int(row["uploads_used"]) if row else 1

    # ---- documents ----
    def create_document(self, user_id, filename, storage_key, size_bytes) -> Document:
        with self._pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO documents (user_id, filename, storage_key, status, size_bytes) "
                f"VALUES (%s, %s, %s, 'uploading', %s) RETURNING {_DOC_COLS}",
                (user_id, filename, storage_key, size_bytes),
            ).fetchone()
        assert row is not None
        return _doc(row)

    def get_document(self, user_id, document_id) -> Document | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"SELECT {_DOC_COLS} FROM documents WHERE id = %s AND user_id = %s",
                (document_id, user_id),
            ).fetchone()
        return _doc(row) if row else None

    def list_documents(self, user_id, query, status, limit, offset):
        where = ["user_id = %(uid)s"]
        params: dict[str, Any] = {"uid": user_id, "limit": limit, "offset": offset}
        if query:
            where.append(r"filename ILIKE %(q)s ESCAPE '\'")
            params["q"] = f"%{_escape_like(query)}%"
        if status:
            where.append("status = %(status)s")
            params["status"] = status
        clause = " AND ".join(where)
        with self._pool.connection() as conn:
            total_row = conn.execute(f"SELECT count(*) AS n FROM documents WHERE {clause}", params).fetchone()
            rows = conn.execute(
                f"SELECT {_DOC_COLS} FROM documents WHERE {clause} "
                "ORDER BY created_at DESC, id LIMIT %(limit)s OFFSET %(offset)s",
                params,
            ).fetchall()
        return [_doc(r) for r in rows], int(total_row["n"]) if total_row else 0

    def set_document_status(self, document_id, status) -> None:
        with self._pool.connection() as conn:
            conn.execute(
                "UPDATE documents SET status = %s, updated_at = now() WHERE id = %s",
                (status, document_id),
            )

    def mark_document_failed(self, document_id, message) -> None:
        with self._pool.connection() as conn:
            conn.execute(
                "UPDATE documents SET status = 'failed', error_message = %s, updated_at = now() "
                "WHERE id = %s",
                (message, document_id),
            )

    def complete_ingestion(self, document_id, user_id, page_count, chunks: list[ChunkDraft],
                           embeddings, embedding_model, embedding_dim) -> None:
        rows = [
            (document_id, user_id, c.chunk_index, c.page_number, c.content, _vec(e))
            for c, e in zip(chunks, embeddings, strict=True)
        ]
        with self._pool.connection() as conn:  # one transaction: all of it or none of it
            conn.execute("DELETE FROM document_chunks WHERE document_id = %s", (document_id,))
            with conn.cursor() as cur:
                cur.executemany(
                    "INSERT INTO document_chunks "
                    "(document_id, user_id, chunk_index, page_number, content, embedding) "
                    "VALUES (%s, %s, %s, %s, %s, %s::vector)",
                    rows,
                )
            conn.execute(
                "UPDATE documents SET status = 'ready', page_count = %s, chunk_count = %s, "
                "embedding_model = %s, embedding_dim = %s, error_message = NULL, updated_at = now() "
                "WHERE id = %s AND user_id = %s",
                (page_count, len(chunks), embedding_model, embedding_dim, document_id, user_id),
            )

    def delete_document(self, user_id, document_id) -> Document | None:
        # Chunks, chat sessions, and messages are removed by ON DELETE CASCADE in the same statement.
        with self._pool.connection() as conn:
            row = conn.execute(
                f"DELETE FROM documents WHERE id = %s AND user_id = %s RETURNING {_DOC_COLS}",
                (document_id, user_id),
            ).fetchone()
        return _doc(row) if row else None

    def fail_stale_documents(self, older_than: timedelta, message: str) -> int:
        with self._pool.connection() as conn:
            cur = conn.execute(
                "UPDATE documents SET status = 'failed', error_message = %s, updated_at = now() "
                "WHERE status IN ('uploading', 'processing') AND updated_at < now() - %s",
                (message, older_than),
            )
            return cur.rowcount

    # ---- retrieval ----
    def search_chunks(self, user_id, query_embedding, top_k, document_ids, embedding_model):
        params: dict[str, Any] = {
            "q": _vec(query_embedding), "uid": user_id, "model": embedding_model, "k": top_k,
        }
        doc_filter = ""
        if document_ids is not None:
            doc_filter = "AND c.document_id = ANY(%(docs)s)"
            params["docs"] = list(document_ids)
        sql = f"""
            SELECT c.id, c.document_id, d.filename, c.page_number, c.chunk_index, c.content,
                   1 - (c.embedding <=> %(q)s::vector) AS score
            FROM document_chunks c
            JOIN documents d ON d.id = c.document_id
            WHERE c.user_id = %(uid)s AND d.user_id = %(uid)s
              AND d.status = 'ready' AND d.embedding_model = %(model)s
              {doc_filter}
            ORDER BY c.embedding <=> %(q)s::vector ASC, c.id ASC
            LIMIT %(k)s
        """
        with self._pool.connection() as conn:
            rows = conn.execute(sql, params).fetchall()
        return [
            RetrievedChunk(r["id"], r["document_id"], r["filename"], r["page_number"],
                           r["chunk_index"], r["content"], float(r["score"]))
            for r in rows
        ]

    # ---- chat ----
    def create_session(self, user_id, document_id, title) -> ChatSession:
        with self._pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO chat_sessions (user_id, document_id, title) VALUES (%s, %s, %s) "
                "RETURNING id, user_id, document_id, title, created_at",
                (user_id, document_id, title),
            ).fetchone()
        assert row is not None
        return _session(row)

    def get_session(self, user_id, session_id) -> ChatSession | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                "SELECT id, user_id, document_id, title, created_at FROM chat_sessions "
                "WHERE id = %s AND user_id = %s",
                (session_id, user_id),
            ).fetchone()
        return _session(row) if row else None

    def list_sessions(self, user_id, document_id, limit, offset) -> list[ChatSession]:
        params: dict[str, Any] = {"uid": user_id, "limit": limit, "offset": offset}
        doc_filter = ""
        if document_id is not None:
            doc_filter = "AND document_id = %(doc)s"
            params["doc"] = document_id
        with self._pool.connection() as conn:
            rows = conn.execute(
                "SELECT id, user_id, document_id, title, created_at FROM chat_sessions "
                f"WHERE user_id = %(uid)s {doc_filter} "
                "ORDER BY created_at DESC, id LIMIT %(limit)s OFFSET %(offset)s",
                params,
            ).fetchall()
        return [_session(r) for r in rows]

    def update_session_title(self, user_id, session_id, title) -> None:
        with self._pool.connection() as conn:
            conn.execute(
                "UPDATE chat_sessions SET title = %s WHERE id = %s AND user_id = %s",
                (title, session_id, user_id),
            )

    def add_message(self, user_id, session_id, role, content, citations) -> ChatMessage:
        with self._pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO chat_messages (session_id, role, content, citations) "
                "SELECT s.id, %s, %s, %s FROM chat_sessions s WHERE s.id = %s AND s.user_id = %s "
                "RETURNING id, session_id, role, content, citations, created_at",
                (role, content, Jsonb(citations), session_id, user_id),
            ).fetchone()
        if row is None:
            raise LookupError("chat session not found for this user")
        return _message(row)

    def list_messages(self, user_id, session_id, limit, offset) -> list[ChatMessage]:
        with self._pool.connection() as conn:
            rows = conn.execute(
                "SELECT m.id, m.session_id, m.role, m.content, m.citations, m.created_at "
                "FROM chat_messages m JOIN chat_sessions s ON s.id = m.session_id "
                "WHERE m.session_id = %s AND s.user_id = %s ORDER BY m.seq LIMIT %s OFFSET %s",
                (session_id, user_id, limit, offset),
            ).fetchall()
        return [_message(r) for r in rows]

    def recent_messages(self, user_id, session_id, limit) -> list[ChatMessage]:
        with self._pool.connection() as conn:
            rows = conn.execute(
                "SELECT m.id, m.session_id, m.role, m.content, m.citations, m.created_at "
                "FROM chat_messages m JOIN chat_sessions s ON s.id = m.session_id "
                "WHERE m.session_id = %s AND s.user_id = %s ORDER BY m.seq DESC LIMIT %s",
                (session_id, user_id, limit),
            ).fetchall()
        return [_message(r) for r in reversed(rows)]

    # ---- api keys ----
    def create_api_key(
        self,
        user_id: uuid.UUID,
        name: str,
        key_prefix: str,
        key_hash: str,
        expires_at: datetime | None = None,
    ) -> ApiKey:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"INSERT INTO api_keys (user_id, name, key_prefix, key_hash, expires_at) "
                f"VALUES (%s, %s, %s, %s, %s) RETURNING {_API_KEY_COLS}",
                (user_id, name, key_prefix, key_hash, expires_at),
            ).fetchone()
        assert row is not None
        return _api_key(row)

    def list_api_keys(self, user_id: uuid.UUID) -> list[ApiKey]:
        with self._pool.connection() as conn:
            rows = conn.execute(
                f"SELECT {_API_KEY_COLS} FROM api_keys WHERE user_id = %s ORDER BY created_at DESC",
                (user_id,),
            ).fetchall()
        return [_api_key(r) for r in rows]

    def count_active_api_keys(self, user_id: uuid.UUID) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                "SELECT count(*) AS n FROM api_keys "
                "WHERE user_id = %s AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())",
                (user_id,),
            ).fetchone()
        return int(row["n"]) if row else 0

    def get_api_key_by_hash(self, key_hash: str) -> ApiKey | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"SELECT {_API_KEY_COLS} FROM api_keys WHERE key_hash = %s",
                (key_hash,),
            ).fetchone()
        return _api_key(row) if row else None

    def touch_api_key(self, key_id: uuid.UUID) -> None:
        with self._pool.connection() as conn:
            conn.execute(
                "UPDATE api_keys SET last_used_at = now() WHERE id = %s",
                (key_id,),
            )

    def revoke_api_key(self, user_id: uuid.UUID, key_id: uuid.UUID) -> ApiKey | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"UPDATE api_keys SET revoked_at = now() "
                f"WHERE id = %s AND user_id = %s AND revoked_at IS NULL RETURNING {_API_KEY_COLS}",
                (key_id, user_id),
            ).fetchone()
        return _api_key(row) if row else None
