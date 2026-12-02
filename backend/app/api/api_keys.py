"""API key management endpoints (create, list, revoke).

All endpoints require an interactive JWT login session so that a leaked API key
cannot mint new keys or revoke other keys.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Response

from app.api.deps import Container, current_jwt_user, get_container
from app.core.errors import RateLimited
from app.domain import ApiKey, User
from app.schemas.api import ApiKeyResponse, CreateApiKeyRequest, CreateApiKeyResponse

router = APIRouter(prefix="/api-keys", tags=["api-keys"])


@router.post("", response_model=CreateApiKeyResponse, status_code=201)
def create_api_key(
    body: CreateApiKeyRequest,
    user: User = Depends(current_jwt_user),
    c: Container = Depends(get_container),
) -> CreateApiKeyResponse:
    if c.limiter is not None:
        limit = c.settings.rate_limit_auth_per_minute
        if not c.limiter.allow(f"api_keys:user:{user.id}", limit, 60):
            raise RateLimited("Terlalu banyak permintaan pembuatan API key. Coba lagi sebentar lagi.")
    record, raw_key = c.auth.create_api_key(
        user_id=user.id,
        name=body.name,
        expires_in_days=body.expires_in_days,
    )
    return CreateApiKeyResponse(
        id=record.id,
        name=record.name,
        key_prefix=record.key_prefix,
        api_key=raw_key,
        expires_at=record.expires_at,
        created_at=record.created_at,
    )


@router.get("", response_model=list[ApiKeyResponse])
def list_api_keys(
    user: User = Depends(current_jwt_user),
    c: Container = Depends(get_container),
) -> list[ApiKey]:
    return c.auth.list_api_keys(user.id)


@router.delete("/{key_id}", status_code=204)
def revoke_api_key(
    key_id: uuid.UUID,
    user: User = Depends(current_jwt_user),
    c: Container = Depends(get_container),
) -> Response:
    c.auth.revoke_api_key(user.id, key_id)
    return Response(status_code=204)
