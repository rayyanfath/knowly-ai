"""Tests for backend operational email alerts (AI outage, failover, 500 bugs, DB down, ingestion error)."""

from __future__ import annotations

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.api.deps import Container
from app.core.config import Settings
from app.core.rate_limit import SlidingWindowLimiter
from app.main import create_app
from app.rag.embeddings import HashingEmbedder
from app.rag.llm import LLMEndpoint, LLMLoadBalancer
from app.rag.types import ExtractionError, LLMError, RagConfig
from app.services.alerts import AlertService, sanitize_text
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.documents import DocumentService
from app.services.search import SearchService
from tests.fakes import FakeExtractor, FakeLLM, InMemoryRepository, InMemoryStorage


class _BrokenLLM:
    def complete(self, system: str, user, model: str | None = None) -> str:
        raise LLMError("upstream 503 service unavailable")


class _HealthyLLM:
    def complete(self, system: str, user, model: str | None = None) -> str:
        return "Jawaban berhasil dari fallback [S1]"


def _make_settings() -> Settings:
    return Settings(
        environment="test",
        database_url="postgresql://test:test@localhost/test",
        jwt_secret="s" * 40,
        llm_api_key="test-key",
        llm_model="test-model",
    )


class _ChatTestRepo(InMemoryRepository):
    def decrement_user_credits(self, user_id, amount: int = 1) -> None:
        pass

    def increment_question_usage(self, user_id) -> None:
        pass


def _make_app(
    *,
    llm=None,
    alerts: AlertService | None = None,
    extractor=None,
    repo=None,
):
    repo = repo or _ChatTestRepo()
    storage = InMemoryStorage()
    embedder = HashingEmbedder(384)
    llm = llm or FakeLLM()
    rag = RagConfig(
        max_upload_bytes=10_000,
        max_pages=5,
        chunk_size_tokens=50,
        chunk_overlap_tokens=10,
        top_k=3,
        history_messages=4,
    )
    settings = _make_settings()
    auth = AuthService(repo, settings.jwt_secret, settings.jwt_expire_minutes)
    container = Container(
        settings=settings,
        auth=auth,
        documents=DocumentService(repo, storage, embedder, extractor or FakeExtractor(), rag, alerts=alerts),
        chat=ChatService(repo, embedder, llm, rag),
        search=SearchService(repo, embedder, rag),
        limiter=SlidingWindowLimiter(),
        repo=repo,
        alerts=alerts,
    )
    return create_app(container=container), repo, auth, container


def test_sanitize_text_redacts_secrets_and_credentials():
    raw = (
        "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.secret "
        "api_key=knw_live_abcdef1234567890 "
        "resend=re_1234567890abcdef "
        "openai=sk-proj1234567890abcdef "
        "gemini=AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz "
        "db=postgresql://postgres:supersecret@db.internal:5432/knowly"
    )
    cleaned = sanitize_text(raw)
    assert "eyJhbGciOiJIUzI1NiJ9.secret" not in cleaned
    assert "knw_live_abcdef1234567890" not in cleaned
    assert "re_1234567890abcdef" not in cleaned
    assert "sk-proj1234567890abcdef" not in cleaned
    assert "AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz" not in cleaned
    assert "supersecret" not in cleaned
    assert "[REDACTED" in cleaned


def test_alert_service_cooldown_dedup_and_suppressed_count():
    now = [1000.0]
    sent: list[tuple[list[str], str, str]] = []

    def fake_sender(recipients: list[str], subject: str, html_body: str) -> bool:
        sent.append((recipients, subject, html_body))
        return True

    alerts = AlertService(
        recipients=["owner@example.com"],
        resend_api_key="re_test_key_1234567890",
        environment="production",
        cooldown_seconds=60.0,
        sender=fake_sender,
        async_dispatch=False,
        clock=lambda: now[0],
    )

    assert alerts.notify(category="ai_outage", title="AI Down", summary="All failed", dedup_key="chat") is True
    assert len(sent) == 1
    assert sent[0][0] == ["owner@example.com"]
    assert "[CRITICAL]" in sent[0][1]

    # Within cooldown -> suppressed
    now[0] = 1010.0
    assert alerts.notify(category="ai_outage", title="AI Down", summary="All failed", dedup_key="chat") is False
    now[0] = 1020.0
    assert alerts.notify(category="ai_outage", title="AI Down", summary="All failed", dedup_key="chat") is False
    assert len(sent) == 1

    # Different dedup_key still goes through immediately
    assert alerts.notify(category="server_error", title="Bug", summary="ZeroDivision", dedup_key="bug") is True
    assert len(sent) == 2

    # After cooldown expires -> sends again and includes suppressed count (2x)
    now[0] = 1061.0
    assert alerts.notify(category="ai_outage", title="AI Down", summary="Still failed", dedup_key="chat") is True
    assert len(sent) == 3
    assert "2x kejadian serupa" in sent[2][2]


def test_alert_service_unconfigured_and_sender_exception_never_crash():
    disabled = AlertService(recipients=[], resend_api_key=None, environment="production", async_dispatch=False)
    assert disabled.is_configured is False
    assert disabled.notify(category="server_error", title="Test", summary="No recipients") is False

    def exploding_sender(_to, _subj, _html):
        raise RuntimeError("Resend network down")

    flaky = AlertService(
        recipients=["owner@example.com"],
        resend_api_key="re_test_key_1234567890",
        environment="production",
        sender=exploding_sender,
        async_dispatch=False,
    )
    # Must not raise
    assert flaky.notify(category="server_error", title="Crash", summary="Boom") is True


def test_ai_outage_sends_critical_email_and_keeps_web_error_clean():
    sent: list[tuple[list[str], str, str]] = []
    alerts = AlertService(
        recipients=["owner@example.com"],
        resend_api_key=None,
        environment="production",
        cooldown_seconds=60.0,
        sender=lambda to, s, h: (sent.append((to, s, h)), True)[1],
        async_dispatch=False,
    )
    lb = LLMLoadBalancer(
        endpoints=[LLMEndpoint(name="primary", client=_BrokenLLM(), priority=1)],
        cooldown_seconds=30.0,
        on_endpoint_failure=lambda name, reason: alerts.notify(
            category="ai_failover",
            severity="WARNING",
            title=f"Provider AI '{name}' Gagal",
            summary="Primary gagal",
            dedup_key=f"endpoint:{name}",
            details=reason,
        ),
    )

    app, repo, auth, container = _make_app(llm=lb, alerts=alerts)
    user = auth.register("u@example.com", "Password123!")
    token = auth.login("u@example.com", "Password123!")
    headers = {"Authorization": f"Bearer {token}"}

    # Upload + ingest a valid document
    doc = container.documents.upload(user.id, "sample.pdf", b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF")
    container.documents.ingest(user.id, doc.id)
    session = container.chat.create_session(user.id, doc.id, "Test")

    with TestClient(app) as client:
        resp = client.post(
            f"/api/v1/chat/sessions/{session.id}/messages",
            json={"content": "Apa isi dokumen ini?"},
            headers=headers,
        )
        assert resp.status_code == 502
        body = resp.json()
        # Web still only receives the clean red-banner error message (no stack trace / internal alert info)
        assert body["error"]["code"] == "upstream_error"
        assert "Layanan AI sedang tidak dapat dihubungi" in body["error"]["message"]
        assert "owner@example.com" not in resp.text

    subjects = [s for _, s, _ in sent]
    assert any("[WARNING]" in s and "primary" in s for s in subjects)
    assert any("[CRITICAL]" in s and "Layanan AI Sedang Tidak Tersedia" in s for s in subjects)
    # Endpoint status snapshot & normalized route path included in critical outage email
    critical_html = next(h for _, s, h in sent if "[CRITICAL]" in s)
    assert "primary: unhealthy" in critical_html
    assert (
        "/api/v1/chat/sessions/{session_id}/messages" in critical_html
        or "/api/v1/chat/sessions/{id}/messages" in critical_html
    )


def test_primary_failover_sends_warning_even_when_fallback_succeeds():
    sent: list[tuple[list[str], str, str]] = []
    alerts = AlertService(
        recipients=["owner@example.com"],
        resend_api_key=None,
        environment="production",
        sender=lambda to, s, h: (sent.append((to, s, h)), True)[1],
        async_dispatch=False,
    )
    lb = LLMLoadBalancer(
        endpoints=[
            LLMEndpoint(name="primary", client=_BrokenLLM(), priority=1),
            LLMEndpoint(name="fallback", client=_HealthyLLM(), priority=2),
        ],
        cooldown_seconds=30.0,
        on_endpoint_failure=lambda name, reason: alerts.notify(
            category="ai_failover",
            severity="WARNING",
            title=f"Provider AI '{name}' Gagal",
            summary="Primary gagal, failover aktif",
            dedup_key=f"endpoint:{name}",
            details=reason,
        ),
    )

    answer = lb.complete("sys", "hi")
    assert "fallback" in answer
    assert len(sent) == 1
    assert "[WARNING]" in sent[0][1]
    assert "primary" in sent[0][1]


def test_unhandled_500_http_5xx_and_db_down_send_critical_alerts():
    sent: list[tuple[list[str], str, str]] = []
    alerts = AlertService(
        recipients=["owner@example.com"],
        resend_api_key=None,
        environment="production",
        sender=lambda to, s, h: (sent.append((to, s, h)), True)[1],
        async_dispatch=False,
    )

    class _DownRepo(InMemoryRepository):
        def ping(self) -> None:
            raise ConnectionError("could not connect to postgresql://user:secretpass@pg:5432/db")

    app, _, _, _ = _make_app(alerts=alerts, repo=_DownRepo())

    @app.get("/_test/bug")
    def trigger_bug():
        raise ZeroDivisionError("division by zero with Bearer supersecrettoken12345")

    @app.get("/_test/http503")
    def trigger_http_503():
        raise HTTPException(status_code=503, detail="Upstream voice gateway down")

    with TestClient(app, raise_server_exceptions=False) as client:
        r_bug = client.get("/_test/bug")
        assert r_bug.status_code == 500
        assert r_bug.json()["error"]["message"] == "Terjadi kesalahan pada server."
        assert "ZeroDivisionError" not in r_bug.text

        r_503 = client.get("/_test/http503")
        assert r_503.status_code == 503

        r_db = client.get("/health/ready")
        assert r_db.status_code == 503

    assert len(sent) == 3
    bug_subj, bug_html = sent[0][1], sent[0][2]
    assert "ZeroDivisionError" in bug_subj
    assert "supersecrettoken12345" not in bug_html
    assert "[REDACTED]" in bug_html

    assert "HTTP 503" in sent[1][1]

    db_subj, db_html = sent[2][1], sent[2][2]
    assert "Database Tidak Dapat Dihubungi" in db_subj
    assert "secretpass" not in db_html


def test_unexpected_ingestion_error_alerts_but_normal_pdf_error_does_not():
    sent: list[tuple[list[str], str, str]] = []
    alerts = AlertService(
        recipients=["owner@example.com"],
        resend_api_key=None,
        environment="production",
        sender=lambda to, s, h: (sent.append((to, s, h)), True)[1],
        async_dispatch=False,
    )

    class _BadPdfExtractor:
        def extract(self, data: bytes, max_pages: int, filename: str = "document.pdf"):
            raise ExtractionError("PDF tidak berisi teks")

    class _CrashExtractor:
        def extract(self, data: bytes, max_pages: int, filename: str = "document.pdf"):
            raise RuntimeError("unexpected parser crash")

    # Normal ExtractionError (bad user PDF) -> NO email alert
    _, _, auth1, c1 = _make_app(alerts=alerts, extractor=_BadPdfExtractor())
    u1 = auth1.register("u1@example.com", "Password123!")
    d1 = c1.documents.upload(u1.id, "scan.pdf", b"%PDF-1.4\n%%EOF")
    c1.documents.ingest(u1.id, d1.id)
    assert len(sent) == 0

    # Unexpected RuntimeError -> WARNING email alert
    _, _, auth2, c2 = _make_app(alerts=alerts, extractor=_CrashExtractor())
    u2 = auth2.register("u2@example.com", "Password123!")
    d2 = c2.documents.upload(u2.id, "crash.pdf", b"%PDF-1.4\n%%EOF")
    c2.documents.ingest(u2.id, d2.id)
    assert len(sent) == 1
    assert "[WARNING]" in sent[0][1]
    assert "RuntimeError" in sent[0][1]
