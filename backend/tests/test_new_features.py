"""Tests for new features: delete account, export user data, share chat session, and response caching."""
from __future__ import annotations

import uuid
import pytest
from app.api.deps import Container
from app.core.config import Settings
from app.domain import User, Document, ChatSession, ChatMessage
from app.rag.types import RagConfig
from app.main import create_app
from fastapi.testclient import TestClient


class MockRepo:
    def __init__(self):
        self.users = {}
        self.docs = {}
        self.sessions = {}
        self.messages = {}

    def get_user(self, user_id):
        return self.users.get(user_id)

    def bump_token_version(self, user_id):
        if user_id in self.users:
            u = self.users[user_id]
            self.users[user_id] = User(u.id, u.email, u.password_hash, u.token_version + 1, u.created_at)

    def delete_user(self, user_id):
        self.users.pop(user_id, None)
        return ["storage-key-1.pdf"]

    def export_user_data(self, user_id):
        return {
            "user": {"id": str(user_id), "email": "test@example.com"},
            "documents": [{"id": str(uuid.uuid4()), "filename": "test.pdf"}],
            "conversations": [{"title": "Test Chat", "messages": [{"role": "user", "content": "hi"}]}],
        }

    def get_session(self, user_id, session_id):
        return self.sessions.get(session_id)

    def list_messages(self, user_id, session_id, limit, offset):
        return self.messages.get(session_id, [])

    def close(self):
        pass


class MockStorage:
    def __init__(self):
        self.deleted = []

    def delete(self, key):
        self.deleted.append(key)


def test_delete_and_export_account():
    repo = MockRepo()
    uid = uuid.uuid4()
    test_user = User(uid, "test@example.com", "hash", 0, None)
    repo.users[uid] = test_user

    mock_container = Container(
        settings=Settings(
            database_url="postgresql://test",
            jwt_secret="super-secret-key-that-is-at-least-32-characters-long",
            storage_dir="./tmp",
            llm_api_key="test",
            llm_model="test",
            environment="development",
        ),
        auth=None,
        documents=None,
        chat=None,
        search=None,
        limiter=None,
        repo=repo,
    )
    from app.services.auth import AuthService
    mock_container.auth = AuthService(repo, mock_container.settings.jwt_secret, 60)
    
    # Storage mock on documents
    class MockDocService:
        def __init__(self):
            self._storage = MockStorage()
    mock_container.documents = MockDocService()

    app = create_app(container=mock_container)
    app.state.container = mock_container
    
    # Override current_user
    from app.api.deps import current_user
    app.dependency_overrides[current_user] = lambda: test_user

    client = TestClient(app)

    # Test export
    export_resp = client.get("/api/v1/auth/me/export")
    assert export_resp.status_code == 200
    assert "test@example.com" in export_resp.text
    assert export_resp.headers["content-type"] == "application/json"

    # Test delete
    del_resp = client.delete("/api/v1/auth/me")
    assert del_resp.status_code == 200
    assert "dihapus" in del_resp.json()["message"]
    assert uid not in repo.users
    assert "storage-key-1.pdf" in mock_container.documents._storage.deleted


def test_share_session_flow():
    repo = MockRepo()
    uid = uuid.uuid4()
    sid = uuid.uuid4()
    test_user = User(uid, "test@example.com", "hash", 0, None)
    repo.users[uid] = test_user
    session = ChatSession(sid, uid, uuid.uuid4(), "Diskusi RAG", None)
    repo.sessions[sid] = session
    repo.messages[sid] = [
        ChatMessage(uuid.uuid4(), sid, "user", "Apa isi bab 1?", [], None),
        ChatMessage(uuid.uuid4(), sid, "assistant", "Isi bab 1 adalah pengantar.", [], None),
    ]

    mock_container = Container(
        settings=Settings(
            database_url="postgresql://test",
            jwt_secret="super-secret-key-that-is-at-least-32-characters-long",
            storage_dir="./tmp",
            llm_api_key="test",
            llm_model="test",
            app_base_url="http://localhost:3000",
            environment="development",
        ),
        auth=None,
        documents=None,
        chat=None,
        search=None,
        limiter=None,
        repo=repo,
    )
    
    class MockChatService:
        def _require_session(self, u_id, s_id):
            return session

    mock_container.chat = MockChatService()

    app = create_app(container=mock_container)
    app.state.container = mock_container
    from app.api.deps import current_user
    app.dependency_overrides[current_user] = lambda: test_user

    client = TestClient(app)

    # 1. Share session (as authenticated user)
    share_resp = client.post(f"/api/v1/chat/sessions/{sid}/share")
    assert share_resp.status_code == 200
    token = share_resp.json()["token"]
    assert "share_url" in share_resp.json()

    # 2. View shared session (without authentication!)
    app.dependency_overrides.clear()
    shared_view = client.get(f"/api/v1/chat/shared/{token}")
    assert shared_view.status_code == 200
    data = shared_view.json()
    assert data["title"] == "Diskusi RAG"
    assert len(data["messages"]) == 2
    assert data["messages"][0]["content"] == "Apa isi bab 1?"
    assert data["messages"][1]["content"] == "Isi bab 1 adalah pengantar."
