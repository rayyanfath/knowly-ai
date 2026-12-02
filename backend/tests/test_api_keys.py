"""Tests for server-to-server API keys (knw_live_...): CRUD, hashing, auth, isolation, and revocation."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.api.deps import Container
from app.core.config import Settings
from app.core.rate_limit import SlidingWindowLimiter
from app.core.security import API_KEY_PREFIX, hash_api_key
from app.domain import ApiKey
from app.main import create_app
from app.rag.embeddings import HashingEmbedder
from app.rag.types import RagConfig
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.documents import DocumentService
from app.services.search import SearchService
from tests.fakes import FakeExtractor, FakeLLM, InMemoryRepository, InMemoryStorage


def _build_test_app():
    repo = InMemoryRepository()
    storage = InMemoryStorage()
    embedder = HashingEmbedder(384)
    llm = FakeLLM()
    rag = RagConfig(
        max_upload_bytes=10_000,
        max_pages=5,
        chunk_size_tokens=50,
        chunk_overlap_tokens=10,
        top_k=3,
        history_messages=4,
    )
    settings = Settings(
        environment="test",
        database_url="postgresql://test:test@localhost/test",
        jwt_secret="s" * 40,
        llm_api_key="test-key",
        llm_model="test-model",
    )
    auth = AuthService(repo, settings.jwt_secret, settings.jwt_expire_minutes)
    container = Container(
        settings=settings,
        auth=auth,
        documents=DocumentService(repo, storage, embedder, FakeExtractor(), rag),
        chat=ChatService(repo, embedder, llm, rag),
        search=SearchService(repo, embedder, rag),
        limiter=SlidingWindowLimiter(),
        repo=repo,
    )
    app = create_app(container=container)
    return app, repo, auth


def test_api_key_lifecycle_and_authentication():
    app, repo, auth = _build_test_app()
    auth.register("owner@example.com", "Password123!")
    jwt_token = auth.login("owner@example.com", "Password123!")
    jwt_headers = {"Authorization": f"Bearer {jwt_token}"}

    with TestClient(app) as client:
        # 1. Create API key via JWT session
        create_resp = client.post(
            "/api/v1/api-keys",
            json={"name": "UMKONE Production", "expires_in_days": 90},
            headers=jwt_headers,
        )
        assert create_resp.status_code == 201
        created = create_resp.json()
        raw_key = created["api_key"]
        assert raw_key.startswith(API_KEY_PREFIX)
        assert created["key_prefix"] == raw_key[:16]
        assert created["name"] == "UMKONE Production"
        assert created["expires_at"] is not None

        # Verify plaintext is never stored in repository
        stored = next(iter(repo.api_keys.values()))
        assert stored.key_hash == hash_api_key(raw_key)
        assert raw_key not in stored.key_hash
        assert raw_key != stored.key_prefix

        # 2. List API keys does not expose plaintext or hash
        list_resp = client.get("/api/v1/api-keys", headers=jwt_headers)
        assert list_resp.status_code == 200
        items = list_resp.json()
        assert len(items) == 1
        assert "api_key" not in items[0]
        assert "key_hash" not in items[0]
        assert items[0]["key_prefix"] == raw_key[:16]

        # 3. Authenticate using X-API-Key header on private endpoints
        me_resp = client.get("/api/v1/auth/me", headers={"X-API-Key": raw_key})
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == "owner@example.com"

        docs_resp = client.get("/api/v1/documents", headers={"X-API-Key": raw_key})
        assert docs_resp.status_code == 200

        # 4. Also authenticate using Authorization: Bearer knw_live_...
        bearer_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {raw_key}"})
        assert bearer_resp.status_code == 200
        assert bearer_resp.json()["email"] == "owner@example.com"

        # last_used_at was updated
        assert repo.api_keys[stored.id].last_used_at is not None

        # 5. API key CANNOT manage API keys (privilege separation)
        assert client.get("/api/v1/api-keys", headers={"X-API-Key": raw_key}).status_code == 401
        assert (
            client.post("/api/v1/api-keys", json={"name": "Escalate"}, headers={"X-API-Key": raw_key}).status_code
            == 401
        )
        assert (
            client.post(
                "/api/v1/api-keys",
                json={"name": "Escalate Bearer"},
                headers={"Authorization": f"Bearer {raw_key}"},
            ).status_code
            == 401
        )

        # 6. Revoke API key -> immediately rejected
        del_resp = client.delete(f"/api/v1/api-keys/{created['id']}", headers=jwt_headers)
        assert del_resp.status_code == 204
        assert client.get("/api/v1/auth/me", headers={"X-API-Key": raw_key}).status_code == 401


def test_api_key_cross_user_isolation_and_expiration():
    app, repo, auth = _build_test_app()
    user_a = auth.register("a@example.com", "Password123!")
    auth.register("b@example.com", "Password123!")
    tok_a = auth.login("a@example.com", "Password123!")
    tok_b = auth.login("b@example.com", "Password123!")

    with TestClient(app) as client:
        created = client.post(
            "/api/v1/api-keys",
            json={"name": "User A Key"},
            headers={"Authorization": f"Bearer {tok_a}"},
        ).json()

        # User B cannot see or revoke User A's key
        assert client.get("/api/v1/api-keys", headers={"Authorization": f"Bearer {tok_b}"}).json() == []
        assert (
            client.delete(
                f"/api/v1/api-keys/{created['id']}",
                headers={"Authorization": f"Bearer {tok_b}"},
            ).status_code
            == 404
        )

        # Expired key is rejected
        record = next(iter(repo.api_keys.values()))
        repo.api_keys[record.id] = ApiKey(
            id=record.id,
            user_id=user_a.id,
            name=record.name,
            key_prefix=record.key_prefix,
            key_hash=record.key_hash,
            last_used_at=record.last_used_at,
            expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
            revoked_at=None,
            created_at=record.created_at,
        )
        assert client.get("/api/v1/auth/me", headers={"X-API-Key": created["api_key"]}).status_code == 401
