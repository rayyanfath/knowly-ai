from __future__ import annotations

import logging
import re
import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api import api_keys, auth, bots, chat, documents, search, subscription, voice
from app.api.deps import Container
from app.core.config import Settings, load_settings
from app.core.errors import AppError, UpstreamError
from app.core.logging import configure_logging
from app.core.rate_limit import SlidingWindowLimiter
from app.db.postgres import PostgresRepository
from app.rag.embeddings import build_embedder
from app.rag.extraction import PyMuPDFExtractor
from app.rag.llm import OpenAICompatLLM, build_llm
from app.services.alerts import AlertService
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.documents import DocumentService
from app.services.search import SearchService
from app.services.storage import LocalFileStorage

logger = logging.getLogger(__name__)
_JSON_BODY_LIMIT = 256 * 1024
_MULTIPART_OVERHEAD = 1024 * 1024
_UUID_PATH_RE = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.IGNORECASE)


def build_container(settings: Settings) -> Container:
    repo = PostgresRepository(settings.database_url)
    alerts = AlertService(
        recipients=settings.alert_email_list,
        resend_api_key=settings.resend_api_key,
        from_email=settings.resend_from_email,
        environment=settings.environment,
        cooldown_seconds=settings.alert_cooldown_seconds,
        enabled=settings.alert_enabled,
    )

    def _on_llm_endpoint_failure(endpoint_name: str, reason: str) -> None:
        alerts.notify(
            category="ai_failover",
            severity="WARNING",
            title=f"Provider AI '{endpoint_name}' Gagal (Failover)",
            summary=(
                f"Endpoint LLM '{endpoint_name}' mengalami kegagalan dan masuk cooldown. "
                "Sistem mencoba failover ke endpoint cadangan."
            ),
            dedup_key=f"endpoint:{endpoint_name}",
            error_type="LLMError",
            details=reason,
            extra={"Endpoint LLM": endpoint_name},
        )

    embedder = build_embedder(
        settings.embedding_provider, settings.embedding_model, settings.embedding_dimension,
        settings.embedding_base_url, settings.embedding_api_key,
    )
    llm = build_llm(
        base_url=settings.llm_base_url,
        api_key=settings.llm_api_key,
        model=settings.llm_model,
        timeout=settings.llm_timeout_seconds,
        max_retries=settings.llm_max_retries,
        temperature=settings.llm_temperature,
        endpoints_json=settings.llm_endpoints_json,
        fallback_base_url=settings.llm_fallback_base_url,
        fallback_api_key=settings.llm_fallback_api_key,
        fallback_model=settings.llm_fallback_model,
        strategy=settings.llm_strategy,
        cooldown_seconds=settings.llm_cooldown_seconds,
        on_endpoint_failure=_on_llm_endpoint_failure,
    )
    rag = settings.rag_config()
    return Container(
        settings=settings,
        auth=AuthService(repo, settings.jwt_secret, settings.jwt_expire_minutes),
        documents=DocumentService(repo, LocalFileStorage(settings.storage_dir), embedder,
                                  PyMuPDFExtractor(llm=llm), rag, alerts=alerts),
        chat=ChatService(repo, embedder, llm, rag),
        search=SearchService(repo, embedder, rag),
        limiter=SlidingWindowLimiter(),
        repo=repo,
        alerts=alerts,
    )


def _error(status: int, code: str, message: str, details: list | None = None) -> JSONResponse:
    body: dict = {"code": code, "message": message}
    if details:
        body["details"] = details
    return JSONResponse(status_code=status, content={"error": body})


def create_app(container: Container | None = None) -> FastAPI:
    owns_container = container is None
    settings = container.settings if container else load_settings()
    configure_logging()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.container = container or build_container(settings)
        recovered = app.state.container.documents.recover_stuck(settings.stuck_document_minutes)
        if recovered:
            logger.warning("stuck_documents_failed", extra={"ctx": {"count": recovered}})
            if app.state.container.alerts is not None:
                app.state.container.alerts.notify(
                    category="stuck_documents",
                    severity="WARNING",
                    title=f"{recovered} Dokumen Macet Di-recover Saat Startup",
                    summary=(
                        f"Ditemukan {recovered} dokumen yang macet lebih dari "
                        f"{settings.stuck_document_minutes} menit dan ditandai failed saat server start."
                    ),
                    dedup_key="startup_stuck_docs",
                    extra={"Jumlah Dokumen": recovered},
                )
        if settings.environment == "production":
            logger.warning(
                "rate_limiter_in_process",
                extra={"ctx": {"hint": "Rate limiter is in-process only. "
                               "With multiple workers, effective limits multiply by worker count. "
                               "Configure rate limiting at the reverse proxy (e.g. Railway/Nginx) for production."}},
            )
            if not settings.cf_turnstile_secret:
                logger.warning(
                    "turnstile_not_configured_production",
                    extra={"ctx": {"hint": "CF_TURNSTILE_SECRET is not set. "
                                   "Turnstile verification is disabled. Auth endpoints are unprotected from bots."}},
                )
        yield
        if owns_container:
            app.state.container.repo.close()

    is_prod = settings.environment == "production"
    app = FastAPI(
        title="Knowly AI", version="1.0.0", lifespan=lifespan,
        docs_url=None if is_prod else "/docs",
        redoc_url=None,
        openapi_url=None if is_prod else "/openapi.json",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,  # bearer tokens in headers, no cookies
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-API-Key"],
    )

    @app.middleware("http")
    async def guard_request_size(request: Request, call_next):
        declared = request.headers.get("content-length")
        if declared and declared.isdigit():
            is_upload = request.method == "POST" and request.url.path.rstrip("/").endswith("/documents")
            limit = settings.max_upload_mb * 1024 * 1024 + _MULTIPART_OVERHEAD if is_upload else _JSON_BODY_LIMIT
            if int(declared) > limit:
                return _error(413, "payload_too_large", "Ukuran permintaan melebihi batas.")
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        if is_prod:
            # Mitigate XSS (protects JWT in localStorage) and clickjacking.
            response.headers.setdefault(
                "Content-Security-Policy",
                "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                "img-src 'self' data: blob:; font-src 'self'; connect-src 'self' " + " ".join(settings.cors_origin_list) + "; "
                "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
            )
            response.headers.setdefault("X-Frame-Options", "DENY")
            response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
            response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(self), geolocation=()")
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")
        return response

    def _get_alerts(request: Request) -> AlertService | None:
        c = getattr(request.app.state, "container", None)
        return getattr(c, "alerts", None) if c is not None else None

    def _route_template(request: Request) -> str:
        route = request.scope.get("route")
        route_path = getattr(route, "path", None)
        if isinstance(route_path, str) and route_path.startswith("/api/"):
            return route_path
        return _UUID_PATH_RE.sub("{id}", request.url.path)

    def _llm_status_summary(request: Request) -> str | None:
        c = getattr(request.app.state, "container", None)
        if c is None:
            return None
        llm = getattr(getattr(c, "chat", None), "_llm", None)
        if llm is None or not hasattr(llm, "get_status"):
            return None
        try:
            statuses = llm.get_status()
            return "; ".join(
                f"{ep['name']}: {'healthy' if ep['is_healthy'] else 'unhealthy'} "
                f"(fails={ep['consecutive_failures']}, cooldown={ep['cooldown_remaining_sec']}s)"
                for ep in statuses
            )
        except Exception:
            return None

    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError):
        alerts = _get_alerts(request)
        if alerts is not None and (isinstance(exc, UpstreamError) or exc.status_code >= 500):
            route_path = _route_template(request)
            endpoint = f"{request.method} {route_path}"
            if isinstance(exc, UpstreamError):
                extra = {}
                llm_summary = _llm_status_summary(request)
                if llm_summary:
                    extra["Status LLM"] = llm_summary
                alerts.notify(
                    category="ai_outage",
                    severity="CRITICAL",
                    title="Layanan AI Sedang Tidak Tersedia (502)",
                    summary=(
                        "Semua provider AI / embedding gagal merespons. "
                        "Pengguna melihat peringatan merah 'Layanan AI sedang tidak dapat dihubungi'."
                    ),
                    dedup_key=f"upstream:{route_path}",
                    endpoint=endpoint,
                    error_type=type(exc).__name__,
                    details=exc.message,
                    extra=extra or None,
                )
            else:
                alerts.notify(
                    category="server_error",
                    severity="CRITICAL",
                    title=f"Application Error {exc.status_code} ({exc.code})",
                    summary="Aplikasi mengembalikan error 5xx saat memproses permintaan.",
                    dedup_key=f"apperror:{exc.code}:{route_path}",
                    endpoint=endpoint,
                    error_type=type(exc).__name__,
                    details=exc.message,
                )
        return _error(exc.status_code, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_: Request, exc: RequestValidationError):
        # Only location + message: never echo submitted values (they may be passwords).
        details = [{"field": ".".join(str(p) for p in e["loc"][1:]), "message": e["msg"]} for e in exc.errors()]
        return _error(422, "validation_error", "Data yang dikirim tidak valid.", details)

    @app.exception_handler(StarletteHTTPException)
    async def http_handler(request: Request, exc: StarletteHTTPException):
        if exc.status_code >= 500:
            alerts = _get_alerts(request)
            if alerts is not None:
                route_path = _route_template(request)
                alerts.notify(
                    category="http_5xx",
                    severity="CRITICAL",
                    title=f"HTTP {exc.status_code} pada {route_path}",
                    summary="Endpoint mengembalikan HTTP 5xx error.",
                    dedup_key=f"http:{exc.status_code}:{route_path}",
                    endpoint=f"{request.method} {route_path}",
                    error_type=f"HTTPException({exc.status_code})",
                    details=str(exc.detail),
                )
        code = {401: "unauthorized", 404: "not_found", 405: "method_not_allowed"}.get(exc.status_code, "http_error")
        return _error(exc.status_code, code, str(exc.detail))

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception):
        logger.error("unhandled_exception", extra={"ctx": {"exc_type": type(exc).__name__}})
        alerts = _get_alerts(request)
        if alerts is not None:
            route_path = _route_template(request)
            tb = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__, limit=-8))
            alerts.notify(
                category="server_error",
                severity="CRITICAL",
                title=f"Server Error / Bug: {type(exc).__name__}",
                summary=f"Terjadi unhandled exception pada {request.method} {route_path}.",
                dedup_key=f"unhandled:{type(exc).__name__}:{route_path}",
                endpoint=f"{request.method} {route_path}",
                error_type=type(exc).__name__,
                details=tb,
            )
        return _error(500, "internal_error", "Terjadi kesalahan pada server.")

    for router in (api_keys.router, auth.router, documents.router, chat.router, search.router, subscription.router, bots.router, voice.router):
        app.include_router(router, prefix="/api/v1")

    @app.get("/", tags=["root"])
    def root() -> dict[str, str]:
        return {
            "name": "Knowly AI Backend API",
            "version": "1.0.0",
            "status": "running",
            "docs": "/docs",
            "health": "/health",
            "frontend": "http://localhost:3000",
            "message": "Backend API aktif! Untuk tampilan web aplikasi Knowly AI, silakan buka http://localhost:3000 (jalankan 'cd frontend && npm run dev' di terminal baru).",
        }

    @app.get("/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/health/ready", tags=["health"])
    def ready(request: Request):
        try:
            request.app.state.container.repo.ping()
        except Exception as exc:
            alerts = _get_alerts(request)
            if alerts is not None:
                alerts.notify(
                    category="database_unavailable",
                    severity="CRITICAL",
                    title="Database Tidak Dapat Dihubungi (503)",
                    summary="Pengecekan koneksi PostgreSQL pada /health/ready gagal.",
                    dedup_key="db_ping_failed",
                    endpoint="GET /health/ready",
                    error_type=type(exc).__name__,
                    details=str(exc),
                )
            return _error(503, "unavailable", "Database tidak dapat dihubungi.")
        return {"status": "ready"}

    @app.get("/health/llm", tags=["health"])
    def llm_health(request: Request):
        llm = request.app.state.container.chat._llm
        if hasattr(llm, "get_status"):
            return {"status": "ok", "endpoints": llm.get_status()}
        return {"status": "ok", "endpoints": []}

    return app


def get_app() -> FastAPI:  # uvicorn --factory app.main:get_app
    return create_app()
