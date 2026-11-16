from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch
import httpx
import pytest
from httpx import ASGITransport, AsyncClient

from app.api.deps import Container
from app.core.config import Settings
from app.core.rate_limit import SlidingWindowLimiter
from app.main import create_app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_voice_session_missing_key() -> None:
    settings = Settings(
        database_url="postgresql://localhost/dummy",
        jwt_secret="a" * 32,
        llm_api_key="test-non-openai-key",
        llm_model="test-model",
        openai_api_key=None,
    )
    container = Container(
        settings=settings,
        auth=MagicMock(),
        documents=MagicMock(),
        chat=MagicMock(),
        search=MagicMock(),
        limiter=SlidingWindowLimiter(),
        repo=MagicMock(),
    )
    app = create_app(container=container)
    app.state.container = container

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        resp = await client.post("/api/v1/voice/session")
        assert resp.status_code == 400
        data = resp.json()
        assert "OPENAI_API_KEY belum dikonfigurasi" in str(data)


@pytest.mark.anyio
async def test_voice_session_success_with_mock() -> None:
    settings = Settings(
        database_url="postgresql://localhost/dummy",
        jwt_secret="a" * 32,
        llm_api_key="sk-test-key",
        llm_model="test-model",
        openai_api_key="sk-realtime-key",
    )
    container = Container(
        settings=settings,
        auth=MagicMock(),
        documents=MagicMock(),
        chat=MagicMock(),
        search=MagicMock(),
        limiter=SlidingWindowLimiter(),
        repo=MagicMock(),
    )
    app = create_app(container=container)
    app.state.container = container

    mock_openai_response = {
        "id": "sess_12345",
        "client_secret": {"value": "ek_secret_token_abc", "expires_at": 1700000000},
        "model": "gpt-4o-realtime-preview-2024-12-17",
        "voice": "alloy",
    }

    mock_resp = httpx.Response(200, json=mock_openai_response, request=httpx.Request("POST", "http://test"))

    mock_client = AsyncMock()
    mock_client.post.return_value = mock_resp
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = None

    with patch("app.api.voice.httpx.AsyncClient", return_value=mock_client):
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post("/api/v1/voice/session")
            assert resp.status_code == 200
            res_data = resp.json()
            assert res_data["client_secret"] == "ek_secret_token_abc"
            assert res_data["session_id"] == "sess_12345"
            assert res_data["model"] == "gpt-4o-realtime-preview-2024-12-17"
            assert res_data["voice"] == "alloy"

