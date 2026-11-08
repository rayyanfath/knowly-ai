"""Cloudflare Turnstile server-side token verification."""

from __future__ import annotations

import logging

import httpx

logger = logging.getLogger(__name__)

VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


async def verify_turnstile(token: str, secret: str, remote_ip: str | None = None) -> bool:
    """Verify a Cloudflare Turnstile token server-side.

    Returns True if verification succeeds, False otherwise.
    """
    payload: dict[str, str] = {
        "secret": secret,
        "response": token,
    }
    if remote_ip:
        payload["remoteip"] = remote_ip

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(VERIFY_URL, data=payload)
            if resp.status_code != 200:
                logger.warning("Turnstile siteverify returned HTTP %s", resp.status_code)
                return False
            data = resp.json()
            success: bool = data.get("success", False)
            if not success:
                codes = data.get("error-codes", [])
                logger.info("Turnstile verification failed: %s", codes)
            return success
    except Exception:
        logger.exception("Turnstile verification request failed")
        return False
