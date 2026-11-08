from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings
from app.core.errors import RateLimited, Unauthorized
from app.core.rate_limit import SlidingWindowLimiter
from app.domain import User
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


def get_container(request: Request) -> Container:
    return request.app.state.container


_bearer = HTTPBearer(auto_error=False)


def current_user(
    request: Request,
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    container: Container = Depends(get_container),
) -> User:
    token: str | None = None
    if creds is not None and creds.scheme.lower() == "bearer":
        token = creds.credentials
    elif "access_token" in request.cookies:
        token = request.cookies.get("access_token")

    if not token:
        raise Unauthorized("Silakan masuk untuk melanjutkan.")
    return container.auth.authenticate(token)


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


_LIMIT_ATTR = {
    "auth": "rate_limit_auth_per_minute",
    "upload": "rate_limit_upload_per_minute",
    "chat": "rate_limit_chat_per_minute",
}


def limit_by_ip(bucket: str) -> Callable[..., None]:
    def dependency(request: Request, container: Container = Depends(get_container)) -> None:
        limit = getattr(container.settings, _LIMIT_ATTR[bucket])
        if not container.limiter.allow(f"{bucket}:ip:{_client_ip(request)}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan. Coba lagi sebentar lagi.")

    return dependency


def limit_by_user(bucket: str) -> Callable[..., User]:
    def dependency(
        user: User = Depends(current_user), container: Container = Depends(get_container)
    ) -> User:
        limit = getattr(container.settings, _LIMIT_ATTR[bucket])
        if not container.limiter.allow(f"{bucket}:user:{user.id}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan. Coba lagi sebentar lagi.")
        return user

    return dependency
