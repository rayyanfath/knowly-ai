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
async def test_voice_session_missing_gemini_key() -> None:
    settings = Settings(
        database_url="postgresql://localhost/dummy",
        jwt_secret="a" * 32,
        llm_api_key="test-non-gemini-key",
        llm_model="test-model",
        gemini_api_key=None,
        llm_fallback_api_key=None,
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
        resp = await client.post("/api/v1/voice/session", json={"provider": "gemini"})
        assert resp.status_code == 400
        data = resp.json()
        assert "GEMINI_API_KEY belum dikonfigurasi" in str(data)


@pytest.mark.anyio
async def test_voice_session_success_gemini_mock() -> None:
    settings = Settings(
        database_url="postgresql://localhost/dummy",
        jwt_secret="a" * 32,
        gemini_api_key="test-gemini-key",
        llm_fallback_api_key=None,
        llm_model="test-model",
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

    mock_gemini_response = {
        "name": "auth_tokens/test_ephemeral_token_12345",
    }

    mock_resp = httpx.Response(200, json=mock_gemini_response, request=httpx.Request("POST", "http://test"))

    mock_client = AsyncMock()
    mock_client.post.return_value = mock_resp
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = None

    with patch("app.api.voice.httpx.AsyncClient", return_value=mock_client):
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post("/api/v1/voice/session", headers={"x-forwarded-for": "192.168.1.100"})
            assert resp.status_code == 200
            res_data = resp.json()
            assert res_data["token"] == "auth_tokens/test_ephemeral_token_12345"
            assert res_data["provider"] == "gemini"
            assert res_data["max_duration_seconds"] == 300
            assert res_data["max_sessions_per_day"] == 3
            assert res_data["remaining_sessions_today"] >= 0
