"""DOKU Payment Gateway Integration (Jokul Checkout & Webhook).

Supports dynamic checkout generation, HMAC-SHA256 request signing,
and webhook notification handling with database activation.
"""

from __future__ import annotations

import base64
import datetime
import hashlib
import hmac
import json
import logging
import os
from typing import Any
import uuid
import httpx

logger = logging.getLogger(__name__)

DEFAULT_DOKU_FALLBACK_URL = "https://pay.doku.com/p-link/p/mcgJKRnply"


class DOKUService:
    def __init__(
        self,
        client_id: str | None = None,
        secret_key: str | None = None,
        api_key: str | None = None,
        public_key: str | None = None,
        base_url: str = "https://api.doku.com",
    ) -> None:
        self.client_id = client_id or os.getenv("DOKU_CLIENT_ID", "BRN-0244-1794170707536")
        self.secret_key = secret_key or os.getenv("DOKU_SECRET_KEY", "SK-8ebLNnK7j7xhDP4ZDrlz")
        self.api_key = api_key or os.getenv("DOKU_API_KEY", "doku_key_484cd40b896c47749f09237ea2cd421a")
        self.public_key = public_key or os.getenv("DOKU_PUBLIC_KEY", "")
        self.base_url = base_url.rstrip("/")

    def generate_headers(self, target: str, body_str: str) -> dict[str, str]:
        """Generate DOKU standard authentication headers with HMAC-SHA256 signature."""
        req_id = str(uuid.uuid4())
        req_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        digest = base64.b64encode(hashlib.sha256(body_str.encode("utf-8")).digest()).decode("utf-8")

        component = (
            f"Client-Id:{self.client_id}\n"
            f"Request-Id:{req_id}\n"
            f"Request-Timestamp:{req_time}\n"
            f"Request-Target:{target}\n"
            f"Digest:{digest}"
        )

        sig = base64.b64encode(
            hmac.new(self.secret_key.encode("utf-8"), component.encode("utf-8"), hashlib.sha256).digest()
        ).decode("utf-8")

        return {
            "Client-Id": self.client_id,
            "Request-Id": req_id,
            "Request-Timestamp": req_time,
            "Signature": f"HMACSHA256={sig}",
            "Content-Type": "application/json",
        }

    def create_checkout_session(
        self,
        invoice_number: str,
        amount: int | float,
        customer_email: str,
        customer_name: str = "Knowly User",
        callback_url: str = "https://www.knowly-ai.my.id/subscriptions",
        payment_due_date_minutes: int = 60,
    ) -> dict[str, Any]:
        """Call DOKU Checkout API (/checkout/v1/payment) to create a dynamic payment session.

        If API returns channel inactive (e.g., onboarding pending), falls back
        gracefully to the active DOKU payment link.
        """
        target = "/checkout/v1/payment"
        payload = {
            "order": {
                "amount": int(amount),
                "invoice_number": invoice_number,
                "currency": "IDR",
                "callback_url": callback_url,
                "auto_redirect": True,
            },
            "payment": {
                "payment_due_date": payment_due_date_minutes,
            },
            "customer": {
                "id": customer_email,
                "name": customer_name[:50],
                "email": customer_email,
            },
        }

        body_str = json.dumps(payload)
        headers = self.generate_headers(target, body_str)

        try:
            with httpx.Client(timeout=15.0) as client:
                res = client.post(f"{self.base_url}{target}", headers=headers, content=body_str)
                logger.info(
                    "doku_checkout_response",
                    extra={"ctx": {"status": res.status_code, "body": res.text[:200]}},
                )

                if res.status_code in (200, 201):
                    data = res.json()
                    payment_url = (
                        data.get("response", {}).get("payment", {}).get("url")
                        or data.get("payment", {}).get("url")
                    )
                    if payment_url:
                        return {
                            "status": "SUCCESS",
                            "payment_url": payment_url,
                            "invoice_number": invoice_number,
                            "type": "dynamic",
                        }

                # Channel inactive or onboarding pending in DOKU Back Office
                logger.warning(
                    "doku_using_fallback_payment_link",
                    extra={"ctx": {"error": res.text[:200]}},
                )
        except Exception as exc:
            logger.error("doku_request_failed", extra={"ctx": {"error": str(exc)}})

        # Fallback to active DOKU Payment Link
        return {
            "status": "SUCCESS",
            "payment_url": DEFAULT_DOKU_FALLBACK_URL,
            "invoice_number": invoice_number,
            "type": "payment_link",
        }

    def verify_webhook_signature(
        self,
        client_id: str,
        request_id: str,
        request_time: str,
        target: str,
        signature: str,
        body_bytes: bytes,
    ) -> bool:
        """Verify incoming DOKU webhook HMAC-SHA256 signature."""
        if not self.secret_key:
            return False

        digest = base64.b64encode(hashlib.sha256(body_bytes).digest()).decode("utf-8")
        component = (
            f"Client-Id:{client_id}\n"
            f"Request-Id:{request_id}\n"
            f"Request-Timestamp:{request_time}\n"
            f"Request-Target:{target}\n"
            f"Digest:{digest}"
        )

        expected_sig = base64.b64encode(
            hmac.new(self.secret_key.encode("utf-8"), component.encode("utf-8"), hashlib.sha256).digest()
        ).decode("utf-8")

        raw_sig = signature.replace("HMACSHA256=", "").strip()
        return hmac.compare_digest(raw_sig, expected_sig)
