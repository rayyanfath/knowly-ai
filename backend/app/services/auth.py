from __future__ import annotations

import hmac
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from app.core.email import send_password_reset_email
from app.core.errors import Conflict, NotFound, Unauthorized, ValidationFailed
from app.core.security import (
    DUMMY_HASH,
    create_access_token,
    create_password_reset_token,
    decode_access_token,
    decode_password_reset_token,
    generate_api_key,
    hash_api_key,
    hash_password,
    is_api_key_format,
    verify_password,
)
from app.domain import ApiKey, User
from app.services.repository import DuplicateEmail, Repository

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MIN_PASSWORD = 8
MAX_PASSWORD = 128


class AuthService:
    def __init__(self, repo: Repository, jwt_secret: str, expire_minutes: int) -> None:
        self._repo = repo
        self._secret = jwt_secret
        self._expire = expire_minutes

    def register(self, email: str, password: str) -> User:
        email = email.strip().lower()
        if len(email) > 254 or not _EMAIL_RE.match(email):
            raise ValidationFailed("Format email tidak valid.")
        if not (MIN_PASSWORD <= len(password) <= MAX_PASSWORD):
            raise ValidationFailed(
                f"Password harus {MIN_PASSWORD}–{MAX_PASSWORD} karakter."
            )
        try:
            return self._repo.create_user(email, hash_password(password))
        except DuplicateEmail:
            raise Conflict("Email sudah terdaftar.") from None

    def login(self, email: str, password: str) -> str:
        user = self._repo.get_user_by_email(email.strip().lower())
        # Verify against a dummy hash when the user is missing so timing does not reveal it.
        ok = verify_password(password, user.password_hash if user else DUMMY_HASH)
        if user is None or not ok:
            raise Unauthorized("Email atau password salah.")
        return create_access_token(user.id, user.token_version, self._secret, self._expire)

    def oauth_login(self, provider: str, email: str, name: str | None = None) -> str:
        import secrets

        email = email.strip().lower()
        if len(email) > 254 or not _EMAIL_RE.match(email):
            raise ValidationFailed("Format email tidak valid.")
        user = self._repo.get_user_by_email(email)
        if user is None:
            dummy_pwd = secrets.token_urlsafe(32)
            user = self._repo.create_user(email, hash_password(dummy_pwd))
        return create_access_token(user.id, user.token_version, self._secret, self._expire)

    async def handle_google_callback(
        self, code: str, redirect_uri: str, client_id: str, client_secret: str
    ) -> str:
        import httpx

        async with httpx.AsyncClient(timeout=15.0) as client:
            token_resp = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if token_resp.status_code != 200:
                raise Unauthorized("Gagal verifikasi kode autentikasi dari Google.")
            token_data = token_resp.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise Unauthorized("Google tidak mengembalikan access token.")

            userinfo_resp = await client.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if userinfo_resp.status_code != 200:
                raise Unauthorized("Gagal mengambil profil akun Google.")
            userinfo = userinfo_resp.json()
            email = userinfo.get("email")
            name = userinfo.get("name")
            if not email:
                raise Unauthorized("Email tidak ditemukan dari akun Google Anda.")

            return self.oauth_login("google", email, name)

    async def handle_github_callback(
        self, code: str, redirect_uri: str, client_id: str, client_secret: str
    ) -> str:
        import httpx

        async with httpx.AsyncClient(timeout=15.0) as client:
            token_resp = await client.post(
                "https://github.com/login/oauth/access_token",
                json={
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "code": code,
                    "redirect_uri": redirect_uri,
                },
                headers={"Accept": "application/json"},
            )
            if token_resp.status_code != 200:
                raise Unauthorized("Gagal verifikasi kode autentikasi dari GitHub.")
            token_data = token_resp.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise Unauthorized(
                    token_data.get("error_description")
                    or "GitHub tidak mengembalikan access token."
                )

            user_resp = await client.get(
                "https://api.github.com/user",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Accept": "application/vnd.github+json",
                    "User-Agent": "Knowly-AI-App",
                },
            )
            if user_resp.status_code != 200:
                raise Unauthorized("Gagal mengambil profil akun GitHub.")
            user_data = user_resp.json()
            email = user_data.get("email")
            name = user_data.get("name") or user_data.get("login")

            if not email:
                # Fetch user's emails if primary is hidden
                emails_resp = await client.get(
                    "https://api.github.com/user/emails",
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Accept": "application/vnd.github+json",
                        "User-Agent": "Knowly-AI-App",
                    },
                )
                if emails_resp.status_code == 200:
                    for item in emails_resp.json():
                        if item.get("primary") and item.get("verified"):
                            email = item.get("email")
                            break
                        if not email and item.get("verified"):
                            email = item.get("email")

            if not email:
                login = user_data.get("login", "github_user")
                email = f"{login}@users.noreply.github.com"

            return self.oauth_login("github", email, name)

    async def handle_microsoft_callback(
        self, code: str, redirect_uri: str, client_id: str, client_secret: str
    ) -> str:
        import httpx

        async with httpx.AsyncClient(timeout=15.0) as client:
            token_resp = await client.post(
                "https://login.microsoftonline.com/common/oauth2/v2.0/token",
                data={
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "code": code,
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if token_resp.status_code != 200:
                raise Unauthorized("Gagal verifikasi kode autentikasi dari Microsoft.")
            token_data = token_resp.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise Unauthorized(
                    token_data.get("error_description")
                    or "Microsoft tidak mengembalikan access token."
                )

            user_resp = await client.get(
                "https://graph.microsoft.com/v1.0/me",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if user_resp.status_code != 200:
                raise Unauthorized("Gagal mengambil profil akun Microsoft.")
            user_data = user_resp.json()
            email = user_data.get("mail") or user_data.get("userPrincipalName")
            name = user_data.get("displayName")
            if not email:
                raise Unauthorized("Email tidak ditemukan dari akun Microsoft Anda.")

            return self.oauth_login("microsoft", email, name)

    def authenticate(self, token: str) -> User:
        user_id, token_version = decode_access_token(token, self._secret)
        user = self._repo.get_user(user_id)
        if user is None or user.token_version != token_version:
            raise Unauthorized("Sesi tidak valid atau sudah berakhir. Silakan masuk lagi.")
        return user

    def logout(self, user_id: uuid.UUID) -> None:
        """Invalidates every token issued to this user so far."""
        self._repo.bump_token_version(user_id)

    def delete_account(self, user_id: uuid.UUID) -> list[str]:
        return self._repo.delete_user(user_id)

    def export_data(self, user_id: uuid.UUID) -> dict[str, Any]:
        return self._repo.export_user_data(user_id)

    async def request_password_reset(
        self,
        email: str,
        base_url: str,
        resend_api_key: str | None = None,
        from_email: str = "Knowly AI <onboarding@resend.dev>",
        expire_minutes: int = 30,
        environment: str = "development",
    ) -> None:
        email = email.strip().lower()
        if len(email) > 254 or not _EMAIL_RE.match(email):
            return
        user = self._repo.get_user_by_email(email)
        if user is None:
            # Timing safety: simulate hashing check so attackers cannot deduce valid emails
            verify_password("dummy-password", DUMMY_HASH)
            return

        token = create_password_reset_token(
            user_id=user.id,
            token_version=user.token_version,
            secret=self._secret,
            expires_minutes=expire_minutes,
        )
        reset_url = f"{base_url.rstrip('/')}/reset-password?token={token}"
        await send_password_reset_email(
            to_email=user.email,
            reset_url=reset_url,
            resend_api_key=resend_api_key,
            from_email=from_email,
            expire_minutes=expire_minutes,
            environment=environment,
        )

    def reset_password(self, token: str, new_password: str) -> None:
        if not (MIN_PASSWORD <= len(new_password) <= MAX_PASSWORD):
            raise ValidationFailed(
                f"Password harus {MIN_PASSWORD}–{MAX_PASSWORD} karakter."
            )
        user_id, token_version = decode_password_reset_token(token, self._secret)
        user = self._repo.get_user(user_id)
        if user is None or user.token_version != token_version:
            raise Unauthorized("Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.")
        self._repo.update_password(user.id, hash_password(new_password))

    # ---- api keys ----
    MAX_ACTIVE_API_KEYS = 20

    def create_api_key(
        self,
        user_id: uuid.UUID,
        name: str,
        expires_in_days: int | None = None,
    ) -> tuple[ApiKey, str]:
        clean_name = name.strip()
        if not (1 <= len(clean_name) <= 80):
            raise ValidationFailed("Nama API key harus 1–80 karakter.")
        if self._repo.count_active_api_keys(user_id) >= self.MAX_ACTIVE_API_KEYS:
            raise Conflict(
                f"Batas maksimum {self.MAX_ACTIVE_API_KEYS} API key aktif tercapai. Cabut key lama terlebih dahulu."
            )
        expires_at: datetime | None = None
        if expires_in_days is not None:
            if not (1 <= expires_in_days <= 365):
                raise ValidationFailed("Masa berlaku API key harus antara 1 sampai 365 hari.")
            expires_at = datetime.now(timezone.utc) + timedelta(days=expires_in_days)

        raw_key, key_prefix, key_hash = generate_api_key()
        record = self._repo.create_api_key(
            user_id=user_id,
            name=clean_name,
            key_prefix=key_prefix,
            key_hash=key_hash,
            expires_at=expires_at,
        )
        return record, raw_key

    def list_api_keys(self, user_id: uuid.UUID) -> list[ApiKey]:
        return self._repo.list_api_keys(user_id)

    def revoke_api_key(self, user_id: uuid.UUID, key_id: uuid.UUID) -> ApiKey:
        revoked = self._repo.revoke_api_key(user_id, key_id)
        if revoked is None:
            raise NotFound("API key tidak ditemukan atau sudah dicabut.")
        return revoked

    def authenticate_api_key(self, raw_key: str) -> User:
        key = raw_key.strip()
        if not is_api_key_format(key):
            raise Unauthorized("Format API key tidak valid.")
        computed_hash = hash_api_key(key)
        record = self._repo.get_api_key_by_hash(computed_hash)
        if record is None or not hmac.compare_digest(record.key_hash, computed_hash):
            raise Unauthorized("API key tidak valid atau sudah dicabut.")
        if record.revoked_at is not None:
            raise Unauthorized("API key sudah dicabut.")
        if record.expires_at is not None and record.expires_at <= datetime.now(timezone.utc):
            raise Unauthorized("API key sudah kedaluwarsa.")
        user = self._repo.get_user(record.user_id)
        if user is None:
            raise Unauthorized("Akun pemilik API key tidak ditemukan.")
        self._repo.touch_api_key(record.id)
        return user
