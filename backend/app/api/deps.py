from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings
from app.core.errors import RateLimited, Unauthorized
from app.core.rate_limit import SlidingWindowLimiter
from app.core.security import API_KEY_PREFIX
from app.domain import User
from app.services.alerts import AlertService
from app.services.auth import AuthService
from app.services.chat import ChatService
from app.services.documents import DocumentService
from app.services.search import SearchService


@dataclass
class Container:
    settings: Settings
    auth: AuthService
    documents: DocumentService
    chat: ChatService
    search: SearchService
    limiter: SlidingWindowLimiter
    repo: object  # exposes ping() / close()
    alerts: AlertService | None = None


def get_container(request: Request) -> Container:
    return request.app.state.container


_bearer = HTTPBearer(auto_error=False)


def current_user(
    request: Request,
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    container: Container = Depends(get_container),
) -> User:
    # 1. Dedicated X-API-Key header for server-to-server integrations
    api_key_header = request.headers.get("x-api-key")
    if api_key_header and api_key_header.strip():
        return container.auth.authenticate_api_key(api_key_header)

    # 2. Authorization: Bearer <token> (supports both JWT and knw_live_ API keys)
    token: str | None = None
    if creds is not None and creds.scheme.lower() == "bearer":
        token = creds.credentials
        if token.startswith(API_KEY_PREFIX):
            return container.auth.authenticate_api_key(token)
    elif "access_token" in request.cookies:
        token = request.cookies.get("access_token")

    if not token:
        raise Unauthorized("Silakan masuk atau sertakan header X-API-Key untuk melanjutkan.")
    return container.auth.authenticate(token)


def current_jwt_user(
    request: Request,
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    container: Container = Depends(get_container),
) -> User:
    """Requires an interactive JWT session (rejects API keys) for sensitive account/key management."""
    if request.headers.get("x-api-key"):
        raise Unauthorized("Kelola API key hanya dapat dilakukan dari sesi login pengguna.")

    token: str | None = None
    if creds is not None and creds.scheme.lower() == "bearer":
        token = creds.credentials
    elif "access_token" in request.cookies:
        token = request.cookies.get("access_token")

    if not token or token.startswith(API_KEY_PREFIX):
        raise Unauthorized("Kelola API key memerlukan sesi login pengguna.")
    return container.auth.authenticate(token)


def _client_ip(request: Request) -> str:
    import ipaddress

    # 1. Cloudflare header
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        cf_clean = cf_ip.strip()
        try:
            ipaddress.ip_address(cf_clean)
            return cf_clean
        except ValueError:
            pass

    # 2. X-Forwarded-For header (reverse proxy e.g. Railway / Vercel)
    xff = request.headers.get("x-forwarded-for")
    if xff:
        parts = [p.strip() for p in xff.split(",") if p.strip()]
        for p in parts:
            try:
                ip = ipaddress.ip_address(p)
                return str(ip)
            except ValueError:
                continue

    # 3. X-Real-IP
    x_real = request.headers.get("x-real-ip")
    if x_real:
        x_clean = x_real.strip()
        try:
            ipaddress.ip_address(x_clean)
            return x_clean
        except ValueError:
            pass

    # 4. Direct socket host
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


_LIMIT_ATTR = {
    "auth": "rate_limit_auth_per_minute",
    "upload": "rate_limit_upload_per_minute",
    "chat": "rate_limit_chat_per_minute",
}


def limit_by_ip(bucket: str) -> Callable[..., None]:
    def dependency(request: Request, container: Container = Depends(get_container)) -> None:
        if container.limiter is None:
            return
        limit = getattr(container.settings, _LIMIT_ATTR[bucket])
        ip = _client_ip(request)
        if not container.limiter.allow(f"{bucket}:ip:{ip}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan dari alamat IP ini. Coba lagi sebentar lagi.")

    return dependency


def limit_by_user(bucket: str) -> Callable[..., User]:
    def dependency(
        user: User = Depends(current_user), container: Container = Depends(get_container)
    ) -> User:
        if container.limiter is None:
            return user
        limit = getattr(container.settings, _LIMIT_ATTR[bucket])
        if not container.limiter.allow(f"{bucket}:user:{user.id}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan untuk akun Anda. Coba lagi sebentar lagi.")
        return user

    return dependency


def limit_by_user_and_ip(bucket: str) -> Callable[..., User]:
    """Dual rate limiter: enforces limits per user AND per client IP address simultaneously."""
    def dependency(
        request: Request,
        user: User = Depends(current_user),
        container: Container = Depends(get_container),
    ) -> User:
        if container.limiter is None:
            return user
        limit = getattr(container.settings, _LIMIT_ATTR[bucket])
        ip = _client_ip(request)
        # Check IP limit first
        if not container.limiter.allow(f"{bucket}:ip:{ip}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan dari alamat IP ini. Coba lagi sebentar lagi.")
        # Check User limit second
        if not container.limiter.allow(f"{bucket}:user:{user.id}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan untuk akun Anda. Coba lagi sebentar lagi.")
        return user

    return dependency
