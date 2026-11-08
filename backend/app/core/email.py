"""Email sending utility supporting Resend API."""

from __future__ import annotations

import logging
import httpx

logger = logging.getLogger(__name__)


def _build_reset_email_html(reset_url: str, expire_minutes: int) -> str:
    return f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Kata Sandi - Knowly AI</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f5f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f5f7; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.06), 0 8px 10px -6px rgba(0,0,0,0.04); border: 1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="padding: 32px 32px 24px; text-align: left; background-color: #0f172a;">
              <span style="font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff;">Knowly AI</span>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <h1 style="margin: 0 0 16px; font-size: 20px; font-weight: 700; color: #0f172a;">Permintaan Reset Kata Sandi</h1>
              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
                Kami menerima permintaan untuk mereset kata sandi akun Knowly AI Anda. Klik tombol di bawah ini untuk membuat kata sandi baru:
              </p>
              
              <div style="text-align: center; margin: 28px 0;">
                <a href="{reset_url}" target="_blank" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 13px 28px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
                  Reset Kata Sandi
                </a>
              </div>

              <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.5; color: #64748b;">
                Tautan ini berlaku selama <strong>{expire_minutes} menit</strong>. Jika Anda tidak dapat mengeklik tombol di atas, salin dan tempel tautan berikut ke browser Anda:
              </p>
              <p style="margin: 0 0 24px; word-break: break-all; font-size: 12px; color: #0284c7; background-color: #f0f9ff; padding: 10px 14px; border-radius: 8px; border: 1px solid #bae6fd;">
                <a href="{reset_url}" style="color: #0284c7; text-decoration: none;">{reset_url}</a>
              </p>

              <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />

              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                Jika Anda tidak meminta perubahan kata sandi, Anda dapat mengabaikan email ini dengan aman. Kata sandi akun Anda tidak akan berubah tanpa tautan ini.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #f8fafc; text-align: center; border-top: 1px solid #f1f5f9;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                &copy; Knowly AI &bull; Tanya Jawab Dokumen Terverifikasi
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


async def send_password_reset_email(
    to_email: str,
    reset_url: str,
    resend_api_key: str | None,
    from_email: str = "Knowly AI <onboarding@resend.dev>",
    expire_minutes: int = 30,
    *,
    environment: str = "development",
) -> bool:
    """Sends password reset email via Resend API.
    
    If resend_api_key is not configured, logs a dev-mode warning and returns True.
    In production, the reset URL is redacted from logs to prevent token leakage.
    """
    if not resend_api_key:
        if environment == "production":
            logger.warning(
                "resend_api_key_missing_production",
                extra={"ctx": {"to": to_email,
                               "hint": "RESEND_API_KEY not configured. Password reset email NOT sent."}},
            )
            return False
        # Development only: log the URL for local testing.
        logger.warning(
            "resend_api_key_missing_dev_mode",
            extra={"ctx": {"to": to_email, "reset_url": reset_url}},
        )
        return True

    payload = {
        "from": from_email,
        "to": [to_email],
        "subject": "Reset Kata Sandi Akun Knowly AI Anda",
        "html": _build_reset_email_html(reset_url, expire_minutes),
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {resend_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            if resp.status_code in (200, 201):
                logger.info("password_reset_email_sent", extra={"ctx": {"to": to_email}})
                return True
            else:
                logger.error(
                    "resend_email_failed",
                    extra={"ctx": {"status": resp.status_code, "response": resp.text}},
                )
                return False
    except Exception as exc:
        logger.error("resend_email_exception", extra={"ctx": {"error": str(exc)}})
        return False
