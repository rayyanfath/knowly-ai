"""Request/response schemas. Internal domain objects are never returned directly."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class _In(BaseModel):
    model_config = ConfigDict(extra="forbid")


class _Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth ----
class RegisterRequest(_In):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)
    cf_turnstile_token: str | None = None


class LoginRequest(_In):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)
    cf_turnstile_token: str | None = None


class ForgotPasswordRequest(_In):
    email: str = Field(max_length=254)
    cf_turnstile_token: str | None = None


class ForgotPasswordResponse(BaseModel):
    message: str


class ResetPasswordRequest(_In):
    token: str
    new_password: str = Field(max_length=128)
    cf_turnstile_token: str | None = None


class ResetPasswordResponse(BaseModel):
    message: str



class GoogleCallbackRequest(_In):
    code: str
    redirect_uri: str


class GoogleUrlResponse(BaseModel):
    url: str


class OAuthCallbackRequest(_In):
    code: str
    redirect_uri: str


class OAuthUrlResponse(BaseModel):
    url: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(_Out):
    id: uuid.UUID
    email: str
    tier: str = "free"
    credits_balance: int = 50
    credits_total: int = 50
    subscription_status: str = "active"
    subscription_period_end: datetime | None = None


# ---- subscriptions ----
class SubscriptionInfoResponse(BaseModel):
    tier: str
    credits_balance: int
    credits_total: int
    is_unlimited: bool
    subscription_status: str
    subscription_period_end: datetime | None
    plan_name: str
    features: list[str]


class UpgradeSubscriptionRequest(_In):
    tier: str = Field(pattern="^(free|pro|unlimited)$")
    billing_cycle: str = Field(default="monthly", pattern="^(monthly|yearly)$")


class UpgradeSubscriptionResponse(BaseModel):
    success: bool
    message: str
    subscription: SubscriptionInfoResponse


class InvoiceResponse(_Out):
    id: uuid.UUID
    tier: str
    amount: int
    currency: str
    billing_cycle: str
    status: str
    created_at: datetime


class UsageStatsResponse(BaseModel):
    questions_today: int
    uploads_this_month: int
    credits_balance: int
    credits_total: int
    limits: dict[str, Any]


# ---- documents ----
class DocumentResponse(_Out):
    id: uuid.UUID
    filename: str
    status: str
    size_bytes: int
    page_count: int | None
    chunk_count: int
    error_message: str | None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    limit: int
    offset: int


class DocumentStatusResponse(_Out):
    id: uuid.UUID
    status: str
    page_count: int | None
    error_message: str | None


class UploadUrlRequest(_In):
    url: str = Field(min_length=1, max_length=2000)
    filename: str | None = Field(default=None, max_length=255)


# ---- chat ----
class CreateSessionRequest(_In):
    document_id: uuid.UUID
    title: str | None = Field(default=None, max_length=120)


class SessionResponse(_Out):
    id: uuid.UUID
    document_id: uuid.UUID
    title: str
    created_at: datetime


class CitationResponse(BaseModel):
    source_id: str
    chunk_id: str
    document_id: str
    document_name: str
    page_number: int
    snippet: str


class MessageResponse(_Out):
    id: uuid.UUID
    role: str
    content: str
    citations: list[CitationResponse]
    created_at: datetime | None


class SendMessageRequest(_In):
    content: str = Field(min_length=1, max_length=2000)
    agent_id: str | None = None
    lang: str | None = Field(default=None, max_length=10)

    @field_validator("content")
    @classmethod
    def not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Pertanyaan tidak boleh kosong.")
        return v


class SendMessageResponse(BaseModel):
    user_message: MessageResponse
    assistant_message: MessageResponse


# ---- search ----
class SearchRequest(_In):
    query: str = Field(min_length=1, max_length=500)
    document_id: uuid.UUID | None = None
    limit: int = Field(default=5, ge=1, le=20)


class SearchResultResponse(BaseModel):
    chunk_id: uuid.UUID
    document_id: uuid.UUID
    document_name: str
    page_number: int
    snippet: str
    score: float


class ErrorBody(BaseModel):
    code: str
    message: str
    details: list[dict[str, Any]] | None = None


class ErrorResponse(BaseModel):
    error: ErrorBody


# ---- api keys ----
class CreateApiKeyRequest(_In):
    name: str = Field(min_length=1, max_length=80)
    expires_in_days: int | None = Field(default=None, ge=1, le=365)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Nama API key tidak boleh kosong.")
        return v


class ApiKeyResponse(_Out):
    id: uuid.UUID
    name: str
    key_prefix: str
    last_used_at: datetime | None = None
    expires_at: datetime | None = None
    revoked_at: datetime | None = None
    created_at: datetime


class CreateApiKeyResponse(BaseModel):
    id: uuid.UUID
    name: str
    key_prefix: str
    api_key: str
    expires_at: datetime | None = None
    created_at: datetime
