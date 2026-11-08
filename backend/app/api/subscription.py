from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import Container, current_user, get_container, limit_by_user
from app.domain import User
from app.schemas.api import (
    InvoiceResponse,
    SubscriptionInfoResponse,
    UpgradeSubscriptionRequest,
    UpgradeSubscriptionResponse,
    UsageStatsResponse,
)
from app.services.subscription_service import get_tier_features, get_tier_limits, TIER_LIMITS

router = APIRouter(prefix="/subscription", tags=["subscription"])


def _build_subscription_info(user: User) -> SubscriptionInfoResponse:
    tier = (user.tier or "free").lower()
    limits = get_tier_limits(tier)
    features = get_tier_features(tier)
    is_unlimited = tier == "unlimited"

    return SubscriptionInfoResponse(
        tier=tier,
        credits_balance=user.credits_balance,
        credits_total=user.credits_total,
        is_unlimited=is_unlimited,
        subscription_status=user.subscription_status,
        subscription_period_end=user.subscription_period_end,
        plan_name=limits.name,
        features=features,
    )


@router.get("/me", response_model=SubscriptionInfoResponse)
def get_my_subscription(
    user: User = Depends(current_user),
) -> SubscriptionInfoResponse:
    """Returns the current subscription and quota status of the authenticated user."""
    return _build_subscription_info(user)


@router.post("/upgrade", response_model=UpgradeSubscriptionResponse)
def upgrade_subscription(
    body: UpgradeSubscriptionRequest,
    user: User = Depends(limit_by_user("auth")),
    c: Container = Depends(get_container),
) -> UpgradeSubscriptionResponse:
    """Safely upgrades, downgrades, or activates a subscription tier for the user."""
    target_tier = body.tier.lower()
    if target_tier not in ("free", "pro", "unlimited"):
        raise HTTPException(status_code=400, detail="Paket langganan tidak valid.")

    cycle = body.billing_cycle.lower()
    if cycle not in ("monthly", "yearly"):
        cycle = "monthly"

    updated_user = c.repo.update_user_subscription(user.id, target_tier, cycle)
    sub_info = _build_subscription_info(updated_user)

    plan_display = get_tier_limits(target_tier).name
    return UpgradeSubscriptionResponse(
        success=True,
        message=f"Selamat! Paket Anda berhasil diubah ke {plan_display}.",
        subscription=sub_info,
    )


@router.get("/invoices", response_model=list[InvoiceResponse])
def list_invoices(
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
) -> list[InvoiceResponse]:
    """Retrieves billing invoice history for auditing."""
    invoices = c.repo.get_subscription_invoices(user.id)
    return [InvoiceResponse.model_validate(inv) for inv in invoices]


@router.get("/usage", response_model=UsageStatsResponse)
def get_usage_stats(
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
) -> UsageStatsResponse:
    """Returns current usage statistics for the authenticated user."""
    questions_today, uploads_month = c.repo.get_usage_today(user.id)
    tier = (user.tier or "free").lower()
    limits = get_tier_limits(tier)

    return UsageStatsResponse(
        questions_today=questions_today,
        uploads_this_month=uploads_month,
        credits_balance=user.credits_balance,
        credits_total=user.credits_total,
        limits={
            "credits_per_month": limits.credits_per_month,
            "max_uploads_per_month": limits.max_uploads_per_month,
            "max_file_size_mb": limits.max_file_size_mb,
            "max_pages_per_pdf": limits.max_pages_per_pdf,
            "max_documents_total": limits.max_documents_total,
            "chat_history_days": limits.chat_history_days,
            "multi_pdf_workspace": limits.multi_pdf_workspace,
            "can_export": limits.can_export,
            "can_compare_docs": limits.can_compare_docs,
            "priority_level": limits.priority_level,
            "support_level": limits.support_level,
        },
    )


@router.post("/refill", response_model=SubscriptionInfoResponse)
def refill_credits(
    user: User = Depends(limit_by_user("auth")),
    c: Container = Depends(get_container),
) -> SubscriptionInfoResponse:
    """Refills user quota according to their tier."""
    refill_amount = 500 if user.tier == "pro" else 50
    c.repo.refill_user_credits(user.id, refill_amount)
    refreshed_user = c.repo.get_user(user.id)
    assert refreshed_user is not None
    return _build_subscription_info(refreshed_user)
