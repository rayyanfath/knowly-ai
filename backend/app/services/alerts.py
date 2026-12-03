"""Backend operational email alerting via Resend API.

Sends sanitized, deduplicated (cooldown-protected), non-blocking email alerts
to the application operator when critical backend failures occur:
- Upstream AI outage (502 / all LLM or embedding providers failed)
- LLM primary endpoint failover (degraded state warning)
- Unhandled server exceptions / 5xx bugs
- Database connectivity failures
- Unexpected document ingestion failures

Never exposes user document content, prompts, passwords, or secrets in alerts,
and never lets an alerting error impact user-facing API responses.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta, timezone
import html
import logging
import re
import threading
import time
from typing import Any

import httpx

logger = logging.getLogger(__name__)

_WIB = timezone(timedelta(hours=7))
_MAX_FINGERPRINTS = 500
_MAX_DETAIL_CHARS = 1800

# Patterns for secrets that must never leak into operational alert emails
_SECRET_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}", re.IGNORECASE), r"\1[REDACTED]"),
    (re.compile(r"knw_live_[A-Za-z0-9_-]{8,}"), "[REDACTED_API_KEY]"),
    (re.compile(r"\bre_[A-Za-z0-9_]{12,}\b"), "[REDACTED_RESEND_KEY]"),
    (re.compile(r"\bsk-[A-Za-z0-9_-]{12,}\b"), "[REDACTED_SECRET_KEY]"),
    (re.compile(r"\bAIza[0-9A-Za-z_-]{20,}\b"), "[REDACTED_GEMINI_KEY]"),
    (re.compile(r"(postgres(?:ql)?://[^:\s/]+:)[^@\s]+(@)", re.IGNORECASE), r"\1[REDACTED]\2"),
    (
        re.compile(
            r"((?:api[_-]?key|token|secret|password|authorization)\s*[=:]\s*['\"]?)([^'\"\s,;}{]+)",
            re.IGNORECASE,
        ),
        r"\1[REDACTED]",
    ),
]

_CATEGORY_LABELS: dict[str, str] = {
    "ai_outage": "Layanan AI Tidak Tersedia (Outage)",
    "ai_failover": "Provider AI Utama Gagal (Failover Aktif)",
    "server_error": "Server Error / Unhandled Bug (500)",
    "http_5xx": "HTTP 5xx Server Error",
    "database_unavailable": "Database Tidak Dapat Dihubungi",
    "ingestion_error": "Gagal Memproses Dokumen (System Error)",
    "stuck_documents": "Dokumen Macet Terdeteksi Saat Startup",
}


def sanitize_text(text: str | None, max_chars: int = _MAX_DETAIL_CHARS) -> str:
    """Redact potential credentials/tokens and truncate overly long diagnostics."""
    if not text:
        return ""
    cleaned = str(text)
    for pattern, replacement in _SECRET_PATTERNS:
        cleaned = pattern.sub(replacement, cleaned)
    if len(cleaned) > max_chars:
        cleaned = cleaned[: max_chars - 16].rstrip() + "\n... [truncated]"
    return cleaned


def _build_alert_html(
    *,
    severity: str,
    category: str,
    title: str,
    summary: str,
    environment: str,
    occurred_at: datetime,
    endpoint: str | None = None,
    error_type: str | None = None,
    details: str | None = None,
    extra: dict[str, Any] | None = None,
    suppressed_count: int = 0,
) -> str:
    is_critical = severity.upper() == "CRITICAL"
    badge_bg = "#dc2626" if is_critical else "#d97706"
    border_accent = "#fecaca" if is_critical else "#fde68a"
    header_bg = "#18181b"
    category_label = _CATEGORY_LABELS.get(category, category)

    wib_str = occurred_at.astimezone(_WIB).strftime("%Y-%m-%d %H:%M:%S WIB")
    utc_str = occurred_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    rows: list[tuple[str, str]] = [
        ("Severity", severity.upper()),
        ("Kategori", category_label),
        ("Environment", environment),
        ("Waktu", f"{wib_str} ({utc_str})"),
    ]
    if endpoint:
        rows.append(("Endpoint", sanitize_text(endpoint, 200)))
    if error_type:
        rows.append(("Tipe Error", sanitize_text(error_type, 120)))
    if suppressed_count > 0:
        rows.append(("Kejadian Sebelumnya (Cooldown)", f"{suppressed_count}x kejadian serupa terlewat"))
    if extra:
        for k, v in extra.items():
            rows.append((sanitize_text(str(k), 60), sanitize_text(str(v), 400)))

    table_rows_html = "\n".join(
        f"""<tr>
          <td style="padding: 8px 12px; font-size: 12px; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9; width: 34%; vertical-align: top;">{html.escape(label)}</td>
          <td style="padding: 8px 12px; font-size: 12px; color: #0f172a; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; border-bottom: 1px solid #f1f5f9; word-break: break-word;">{html.escape(val)}</td>
        </tr>"""
        for label, val in rows
    )

    details_block = ""
    if details:
        safe_details = html.escape(sanitize_text(details))
        details_block = f"""
        <div style="margin-top: 20px;">
          <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #475569;">Detail Teknis</p>
          <pre style="margin: 0; padding: 14px; background-color: #0f172a; color: #e2e8f0; border-radius: 10px; font-size: 11.5px; line-height: 1.5; overflow-x: auto; white-space: pre-wrap; word-break: break-word;">{safe_details}</pre>
        </div>"""

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f5f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f5f7; padding: 28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid {border_accent}; box-shadow: 0 8px 20px rgba(0,0,0,0.06);">
          <tr>
            <td style="padding: 22px 26px; background-color: {header_bg};">
              <span style="display: inline-block; background-color: {badge_bg}; color: #ffffff; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; padding: 4px 10px; border-radius: 999px; text-transform: uppercase;">{html.escape(severity.upper())}</span>
              <span style="margin-left: 10px; font-size: 16px; font-weight: 800; color: #ffffff; vertical-align: middle;">Knowly AI System Alarm</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 26px;">
              <h1 style="margin: 0 0 10px; font-size: 18px; font-weight: 700; color: #0f172a;">{html.escape(sanitize_text(title, 200))}</h1>
              <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.55; color: #334155;">{html.escape(sanitize_text(summary, 600))}</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; border-collapse: collapse;">
                {table_rows_html}
              </table>
              {details_block}

              <p style="margin: 20px 0 0; font-size: 12px; color: #64748b; line-height: 1.5;">
                Email ini dikirim otomatis oleh backend Knowly AI. Tidak ada data sensitif/dokumen pengguna yang disertakan.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 14px 26px; background-color: #f8fafc; border-top: 1px solid #f1f5f9; text-align: center;">
              <span style="font-size: 11px; color: #94a3b8;">Knowly AI Monitoring &bull; Anti-spam cooldown aktif</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


class AlertService:
    """Thread-safe, cooldown-deduplicated operational email alerter via Resend."""

    def __init__(
        self,
        recipients: list[str],
        resend_api_key: str | None,
        from_email: str = "Knowly AI <onboarding@resend.dev>",
        *,
        environment: str = "development",
        cooldown_seconds: float = 900.0,
        enabled: bool = True,
        sender: Callable[[list[str], str, str], bool] | None = None,
        async_dispatch: bool = True,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._recipients = [r.strip() for r in recipients if r and r.strip()]
        self._resend_api_key = (resend_api_key or "").strip() or None
        self._from_email = from_email
        self._environment = environment
        self._cooldown_seconds = max(0.0, float(cooldown_seconds))
        self._enabled = enabled
        self._sender = sender
        self._async_dispatch = async_dispatch
        self._clock = clock

        self._lock = threading.Lock()
        self._last_sent: dict[str, float] = {}
        self._suppressed: dict[str, int] = {}

    @property
    def is_configured(self) -> bool:
        if not self._enabled or not self._recipients:
            return False
        if self._sender is not None:
            return True
        if self._environment == "test":
            return False
        return bool(self._resend_api_key)

    def notify(
        self,
        *,
        category: str,
        title: str,
        summary: str,
        severity: str = "CRITICAL",
        dedup_key: str | None = None,
        endpoint: str | None = None,
        error_type: str | None = None,
        details: str | None = None,
        extra: dict[str, Any] | None = None,
    ) -> bool:
        """Queue or send an operational alert email if not in cooldown.

        Returns True if an alert dispatch was accepted, False if skipped/suppressed.
        Never raises exceptions to callers.
        """
        try:
            if not self.is_configured:
                if self._enabled and self._recipients and not self._resend_api_key and self._environment != "test":
                    logger.warning(
                        "alert_email_skipped_missing_resend_key",
                        extra={"ctx": {"category": category, "severity": severity}},
                    )
                return False

            fingerprint = f"{category}:{dedup_key or title}"
            now = self._clock()

            with self._lock:
                last = self._last_sent.get(fingerprint)
                if last is not None and (now - last) < self._cooldown_seconds:
                    self._suppressed[fingerprint] = self._suppressed.get(fingerprint, 0) + 1
                    logger.info(
                        "alert_email_suppressed_cooldown",
                        extra={"ctx": {"fingerprint": fingerprint, "suppressed": self._suppressed[fingerprint]}},
                    )
                    return False

                suppressed_count = self._suppressed.pop(fingerprint, 0)
                if len(self._last_sent) >= _MAX_FINGERPRINTS and fingerprint not in self._last_sent:
                    oldest_key = min(self._last_sent, key=self._last_sent.__getitem__)
                    self._last_sent.pop(oldest_key, None)
                    self._suppressed.pop(oldest_key, None)
                self._last_sent[fingerprint] = now

            subject = f"[Knowly AI][{severity.upper()}] {sanitize_text(title, 120)}"
            html_body = _build_alert_html(
                severity=severity,
                category=category,
                title=title,
                summary=summary,
                environment=self._environment,
                occurred_at=datetime.now(timezone.utc),
                endpoint=endpoint,
                error_type=error_type,
                details=details,
                extra=extra,
                suppressed_count=suppressed_count,
            )

            if self._async_dispatch:
                t = threading.Thread(
                    target=self._dispatch_safe,
                    args=(subject, html_body, category, fingerprint),
                    daemon=True,
                )
                t.start()
            else:
                self._dispatch_safe(subject, html_body, category, fingerprint)
            return True
        except Exception as exc:
            logger.error("alert_notify_unexpected_error", extra={"ctx": {"exc_type": type(exc).__name__}})
            return False

    def _dispatch_safe(self, subject: str, html_body: str, category: str, fingerprint: str) -> None:
        try:
            ok = self._send_email(subject, html_body)
            if ok:
                logger.info(
                    "alert_email_sent",
                    extra={"ctx": {"category": category, "recipients": len(self._recipients)}},
                )
            else:
                # Allow quick retry if delivery actually failed
                with self._lock:
                    self._last_sent.pop(fingerprint, None)
        except Exception as exc:
            with self._lock:
                self._last_sent.pop(fingerprint, None)
            logger.error(
                "alert_email_dispatch_exception",
                extra={"ctx": {"category": category, "exc_type": type(exc).__name__}},
            )

    def _send_email(self, subject: str, html_body: str) -> bool:
        if self._sender is not None:
            return bool(self._sender(list(self._recipients), subject, html_body))

        if not self._resend_api_key:
            return False

        payload = {
            "from": self._from_email,
            "to": self._recipients,
            "subject": subject,
            "html": html_body,
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {self._resend_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
        if resp.status_code in (200, 201):
            return True
        logger.error(
            "alert_resend_failed",
            extra={"ctx": {"status": resp.status_code, "response": sanitize_text(resp.text, 300)}},
        )
        return False
