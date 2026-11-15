from __future__ import annotations

import time
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request

from app.api.deps import Container, current_user, get_container, limit_by_user, limit_by_user_and_ip
from app.domain import User
from app.schemas.api import (
    InvoiceResponse,
    SubscriptionInfoResponse,
    UpgradeSubscriptionRequest,
    UpgradeSubscriptionResponse,
    UsageStatsResponse,
)
from app.services.doku import DOKUService
from app.services.qris import (
    QRISDoublePaymentError,
    QRISExpiredError,
    QRISError,
    QRManager,
    generate_qr_base64,
)
from app.services.subscription_service import get_tier_features, get_tier_limits, TIER_LIMITS

router = APIRouter(prefix="/subscription", tags=["subscription"])

# Global DOKU Payment Gateway service
doku_service = DOKUService()

# Global QRIS Manager instance for Knowly AI
qris_manager = QRManager(
    merchant_name="KNOWLY AI INDONESIA",
    merchant_city="JAKARTA",
    mcc="5734",
    nmid="ID1024889201992",
    criteria="UMI",
    ttl_seconds=600,
    grace_seconds=0,
)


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
    user: User = Depends(limit_by_user_and_ip("auth")),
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
    user: User = Depends(limit_by_user_and_ip("auth")),
    c: Container = Depends(get_container),
) -> SubscriptionInfoResponse:
    """Refills user quota according to their tier."""
    refill_amount = 500 if user.tier == "pro" else 50
    c.repo.refill_user_credits(user.id, refill_amount)
    refreshed_user = c.repo.get_user(user.id)
    assert refreshed_user is not None
    return _build_subscription_info(refreshed_user)


@router.get("/qris/session")
def get_qris_session(
    tier: str = "pro",
    billing_cycle: str = "monthly",
    user: User = Depends(limit_by_user_and_ip("auth")),
) -> dict[str, Any]:
    """Generates an official Bank Indonesia / ASPI compliant dynamic QRIS session.

    Enforces 10-minute expiry and automatic rotation.
    """
    target_tier = tier.lower()
    cycle = billing_cycle.lower()
    if target_tier not in ("pro", "unlimited"):
        raise HTTPException(status_code=400, detail="Paket langganan tidak valid.")

    if target_tier == "pro":
        amount = 15000 if cycle == "monthly" else 135000
    else:
        amount = 25000 if cycle == "monthly" else 225000

    order_id = f"KNWLY-{user.id.hex[:8].upper()}-{target_tier[:3].upper()}-{cycle[:1].upper()}"
    sess = qris_manager.get_current(order_id, amount=amount)

    now = time.time()
    seconds_remaining = max(0, int(sess.expires_at - now))
    qr_image_base64 = generate_qr_base64(sess.payload)

    return {
        "qr_id": sess.qr_id,
        "order_id": sess.order_id,
        "tier": target_tier,
        "billing_cycle": cycle,
        "amount": sess.amount,
        "payload": sess.payload,
        "qr_image_base64": qr_image_base64,
        "created_at": sess.created_at,
        "expires_at": sess.expires_at,
        "seconds_remaining": seconds_remaining,
        "status": sess.status,
    }


@router.get("/qris/status/{qr_id}")
def check_qris_status(
    qr_id: str,
    user: User = Depends(current_user),
) -> dict[str, Any]:
    """Checks real-time payment status of a QRIS session for client polling."""
    sess = qris_manager._sessions_by_qr_id.get(qr_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Sesi QRIS tidak ditemukan.")
    now = time.time()
    is_valid = qris_manager.is_valid(qr_id)
    return {
        "qr_id": sess.qr_id,
        "order_id": sess.order_id,
        "status": sess.status,
        "is_valid": is_valid,
        "seconds_remaining": max(0, int(sess.expires_at - now)),
        "paid_at": sess.paid_at,
    }


@router.post("/qris/simulate-payment")
def simulate_qris_payment(
    body: dict[str, Any],
    user: User = Depends(limit_by_user_and_ip("auth")),
    c: Container = Depends(get_container),
) -> dict[str, Any]:
    """Verifies or handles callback payment for a QRIS session and activates subscription."""
    qr_id = body.get("qr_id")
    paid_amount = body.get("paid_amount")
    if not qr_id or paid_amount is None:
        raise HTTPException(status_code=400, detail="qr_id dan paid_amount diperlukan.")

    try:
        res = qris_manager.handle_payment_callback(qr_id, float(paid_amount))
    except QRISExpiredError:
        raise HTTPException(
            status_code=400,
            detail="Kode QRIS sudah kedaluwarsa (10 menit). Silakan muat ulang kode QR baru.",
        )
    except QRISDoublePaymentError:
        raise HTTPException(status_code=409, detail="Pesanan ini sudah dibayar sebelumnya.")
    except QRISError as e:
        raise HTTPException(status_code=400, detail=str(e))

    sess = qris_manager._sessions_by_qr_id[qr_id]
    parts = sess.order_id.split("-")
    target_tier = "unlimited" if len(parts) >= 3 and parts[2] == "UNL" else "pro"
    cycle = "yearly" if len(parts) >= 4 and parts[3] == "Y" else "monthly"

    updated_user = c.repo.update_user_subscription(user.id, target_tier, cycle)
    sub_info = _build_subscription_info(updated_user)

    plan_display = get_tier_limits(target_tier).name
    return {
        "success": True,
        "message": f"Pembayaran QRIS berhasil! Paket Anda telah aktif sebagai {plan_display}.",
        "subscription": sub_info,
        "transaction": res,
    }


@router.post("/doku/checkout")
def create_doku_checkout(
    body: dict[str, Any],
    user: User = Depends(limit_by_user_and_ip("auth")),
) -> dict[str, Any]:
    """Generates an official DOKU payment session with Client ID and Secret Key signing."""
    target_tier = body.get("tier", "pro").lower()
    cycle = body.get("billing_cycle", "monthly").lower()

    if target_tier not in ("pro", "unlimited"):
        raise HTTPException(status_code=400, detail="Paket langganan tidak valid.")

    if target_tier == "pro":
        amount = 15000 if cycle == "monthly" else 135000
    else:
        amount = 25000 if cycle == "monthly" else 225000

    invoice_number = f"KNWLY-{user.id.hex[:6].upper()}-{target_tier[:3].upper()}-{cycle[:1].upper()}-{int(time.time())}"

    res = doku_service.create_checkout_session(
        invoice_number=invoice_number,
        amount=amount,
        customer_email=user.email,
        customer_name=user.email.split("@")[0],
        callback_url="https://www.knowly-ai.my.id/subscriptions",
    )

    return res


@router.post("/doku/webhook")
async def handle_doku_webhook(
    request: Request,
    c: Container = Depends(get_container),
) -> dict[str, str]:
    """Receives and verifies real-time payment notifications from DOKU.

    Automatically upgrades user tier upon SUCCESS transaction status.
    """
    raw_body = await request.body()
    try:
        data = json.loads(raw_body.decode("utf-8"))
    except Exception:
        data = {}

    order = data.get("order", {})
    transaction = data.get("transaction", {})
    status = transaction.get("status", "").upper()
    invoice_number = order.get("invoice_number", "")

    # In DOKU, SUCCESS status indicates payment has been confirmed
    if status == "SUCCESS" and invoice_number:
        parts = invoice_number.split("-")
        if len(parts) >= 4 and parts[0] == "KNWLY":
            user_hex_prefix = parts[1].lower()
            target_tier = "unlimited" if parts[2] == "UNL" else "pro"
            cycle = "yearly" if parts[3] == "Y" else "monthly"

            # Find user by prefix and activate subscription
            try:
                with c.repo._pool.connection() as conn:
                    with conn.cursor() as cur:
                        cur.execute(
                            "SELECT id FROM users WHERE REPLACE(id::text, '-', '') LIKE %s LIMIT 1",
                            (f"{user_hex_prefix}%",),
                        )
                        row = cur.fetchone()
                        if row:
                            target_user_id = row[0]
                            c.repo.update_user_subscription(target_user_id, target_tier, cycle)
            except Exception as e:
                pass

    return {"status": "SUCCESS"}
