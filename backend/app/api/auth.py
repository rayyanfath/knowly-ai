import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response

from app.api.deps import Container, current_user, get_container, limit_by_ip
from app.core.turnstile import verify_turnstile
from app.domain import User
from app.schemas.api import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    GoogleCallbackRequest,
    GoogleUrlResponse,
    LoginRequest,
    OAuthCallbackRequest,
    OAuthUrlResponse,
    RegisterRequest,
    ResetPasswordRequest,
    ResetPasswordResponse,
    TokenResponse,
    UserResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


def _validate_oauth_redirect_uri(redirect_uri: str, allowed_origins: list[str]) -> None:
    """Ensure OAuth redirect_uri is within allowed CORS origins or local development domains."""
    from urllib.parse import urlparse

    parsed = urlparse(redirect_uri)
    if parsed.scheme not in ("http", "https"):
        raise HTTPException(status_code=400, detail="redirect_uri skema tidak valid.")

    origin = f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
    normalized_allowed = [o.rstrip("/") for o in allowed_origins]

    is_localhost = parsed.hostname in ("localhost", "127.0.0.1")
    if origin not in normalized_allowed and not is_localhost:
        raise HTTPException(
            status_code=400,
            detail="redirect_uri tidak terdaftar dalam domain yang diizinkan.",
        )


async def _check_turnstile(
    token: str | None,
    secret_configured: str | None,
    client_ip: str | None,
    environment: str = "development",
) -> None:
    is_prod = environment.strip().lower() in ("production", "prod")

    if not secret_configured:
        if token:
            if is_prod:
                raise HTTPException(
                    status_code=400,
                    detail="CF_TURNSTILE_SECRET harus dikonfigurasi di lingkungan produksi.",
                )
            # Client sent a token but server has no secret to verify it — use Cloudflare test key in dev.
            secret_configured = "1x0000000000000000000000000000000AA"
        else:
            if is_prod:
                raise HTTPException(
                    status_code=400,
                    detail="Verifikasi keamanan Cloudflare Turnstile wajib di lingkungan produksi.",
                )
            # Neither secret nor token: Turnstile is not configured. Log warning and skip in dev.
            logger.warning(
                "turnstile_not_configured",
                extra={"ctx": {"client_ip": client_ip,
                               "hint": "Set CF_TURNSTILE_SECRET to enable Turnstile verification."}},
            )
            return

    if not token:
        raise HTTPException(
            status_code=400,
            detail="Verifikasi keamanan Cloudflare Turnstile diperlukan.",
        )

    if token.startswith("XXXX.DUMMY") or token == "dummy-token-for-dev":
        if is_prod:
            raise HTTPException(
                status_code=400,
                detail="Token pengujian Turnstile tidak diizinkan di lingkungan produksi.",
            )
        # Dev testing token: always accept on local dev without external network dependency
        return

    valid = await verify_turnstile(token, secret_configured, remote_ip=client_ip)
    if not valid and not is_prod and secret_configured != "1x0000000000000000000000000000000AA":
        valid = await verify_turnstile(token, "1x0000000000000000000000000000000AA", remote_ip=client_ip)

    if not valid:
        raise HTTPException(
            status_code=400,
            detail="Verifikasi Cloudflare Turnstile gagal atau kedaluwarsa. Silakan coba lagi.",
        )


@router.post("/register", response_model=UserResponse, status_code=201,
             dependencies=[Depends(limit_by_ip("auth"))])
async def register(
    body: RegisterRequest,
    request: Request,
    c: Container = Depends(get_container),
) -> User:
    client_ip = request.client.host if request.client else None
    await _check_turnstile(body.cf_turnstile_token, c.settings.cf_turnstile_secret, client_ip, c.settings.environment)
    return c.auth.register(body.email, body.password)


@router.post("/login", response_model=TokenResponse, dependencies=[Depends(limit_by_ip("auth"))])
async def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    c: Container = Depends(get_container),
) -> TokenResponse:
    client_ip = request.client.host if request.client else None
    await _check_turnstile(body.cf_turnstile_token, c.settings.cf_turnstile_secret, client_ip, c.settings.environment)
    token = c.auth.login(body.email, body.password)
    is_prod = c.settings.environment == "production"
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=c.settings.jwt_expire_minutes * 60,
    )
    return TokenResponse(access_token=token)


@router.post("/forgot-password", response_model=ForgotPasswordResponse,
             dependencies=[Depends(limit_by_ip("auth"))])
async def forgot_password(
    body: ForgotPasswordRequest,
    request: Request,
    c: Container = Depends(get_container),
) -> ForgotPasswordResponse:
    client_ip = request.client.host if request.client else None
    await _check_turnstile(body.cf_turnstile_token, c.settings.cf_turnstile_secret, client_ip, c.settings.environment)
    await c.auth.request_password_reset(
        email=body.email,
        base_url=c.settings.app_base_url,
        resend_api_key=c.settings.resend_api_key,
        from_email=c.settings.resend_from_email,
        expire_minutes=c.settings.password_reset_expire_minutes,
        environment=c.settings.environment,
    )
    return ForgotPasswordResponse(
        message="Jika email Anda terdaftar, tautan untuk mereset kata sandi telah dikirim ke kotak masuk Anda."
    )


@router.post("/reset-password", response_model=ResetPasswordResponse,
             dependencies=[Depends(limit_by_ip("auth"))])
async def reset_password(
    body: ResetPasswordRequest,
    request: Request,
    c: Container = Depends(get_container),
) -> ResetPasswordResponse:
    client_ip = request.client.host if request.client else None
    await _check_turnstile(body.cf_turnstile_token, c.settings.cf_turnstile_secret, client_ip, c.settings.environment)
    c.auth.reset_password(token=body.token, new_password=body.new_password)
    return ResetPasswordResponse(
        message="Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru Anda."
    )



@router.get("/google/url", response_model=GoogleUrlResponse)
def get_google_auth_url(
    redirect_uri: str = Query(...), c: Container = Depends(get_container)
) -> GoogleUrlResponse:
    _validate_oauth_redirect_uri(redirect_uri, c.settings.cors_origin_list)
    client_id = c.settings.google_client_id
    if not client_id:
        raise HTTPException(
            status_code=400,
            detail="GOOGLE_CLIENT_ID belum dikonfigurasi di server backend.",
        )
    import urllib.parse

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "online",
        "prompt": "select_account",
    }
    url = f"https://accounts.google.com/o/oauth2/v2/auth?{urllib.parse.urlencode(params)}"
    return GoogleUrlResponse(url=url)


@router.post("/google/callback", response_model=TokenResponse)
async def google_callback(
    body: GoogleCallbackRequest, c: Container = Depends(get_container)
) -> TokenResponse:
    _validate_oauth_redirect_uri(body.redirect_uri, c.settings.cors_origin_list)
    client_id = c.settings.google_client_id
    client_secret = c.settings.google_client_secret
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=400,
            detail="Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) belum dikonfigurasi di server backend.",
        )
    token = await c.auth.handle_google_callback(
        code=body.code,
        redirect_uri=body.redirect_uri,
        client_id=client_id,
        client_secret=client_secret,
    )
    return TokenResponse(access_token=token)


@router.get("/github/url", response_model=OAuthUrlResponse)
def get_github_auth_url(
    redirect_uri: str = Query(...), c: Container = Depends(get_container)
) -> OAuthUrlResponse:
    _validate_oauth_redirect_uri(redirect_uri, c.settings.cors_origin_list)
    client_id = c.settings.github_client_id
    if not client_id:
        raise HTTPException(
            status_code=400,
            detail="GITHUB_CLIENT_ID belum dikonfigurasi di server backend.",
        )
    import urllib.parse

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": "read:user user:email",
    }
    url = f"https://github.com/login/oauth/authorize?{urllib.parse.urlencode(params)}"
    return OAuthUrlResponse(url=url)


@router.post("/github/callback", response_model=TokenResponse)
async def github_callback(
    body: OAuthCallbackRequest, c: Container = Depends(get_container)
) -> TokenResponse:
    _validate_oauth_redirect_uri(body.redirect_uri, c.settings.cors_origin_list)
    client_id = c.settings.github_client_id
    client_secret = c.settings.github_client_secret
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=400,
            detail="GitHub OAuth credentials (GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET) belum dikonfigurasi di server backend.",
        )
    token = await c.auth.handle_github_callback(
        code=body.code,
        redirect_uri=body.redirect_uri,
        client_id=client_id,
        client_secret=client_secret,
    )
    return TokenResponse(access_token=token)


@router.get("/microsoft/url", response_model=OAuthUrlResponse)
def get_microsoft_auth_url(
    redirect_uri: str = Query(...), c: Container = Depends(get_container)
) -> OAuthUrlResponse:
    _validate_oauth_redirect_uri(redirect_uri, c.settings.cors_origin_list)
    client_id = c.settings.microsoft_client_id
    if not client_id:
        raise HTTPException(
            status_code=400,
            detail="MICROSOFT_CLIENT_ID belum dikonfigurasi di server backend.",
        )
    import urllib.parse

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile User.Read",
        "response_mode": "query",
    }
    url = f"https://login.microsoftonline.com/common/oauth2/v2.0/authorize?{urllib.parse.urlencode(params)}"
    return OAuthUrlResponse(url=url)


@router.post("/microsoft/callback", response_model=TokenResponse)
async def microsoft_callback(
    body: OAuthCallbackRequest, c: Container = Depends(get_container)
) -> TokenResponse:
    _validate_oauth_redirect_uri(body.redirect_uri, c.settings.cors_origin_list)
    client_id = c.settings.microsoft_client_id
    client_secret = c.settings.microsoft_client_secret
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=400,
            detail="Microsoft OAuth credentials (MICROSOFT_CLIENT_ID / MICROSOFT_CLIENT_SECRET) belum dikonfigurasi di server backend.",
        )
    token = await c.auth.handle_microsoft_callback(
        code=body.code,
        redirect_uri=body.redirect_uri,
        client_id=client_id,
        client_secret=client_secret,
    )
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserResponse)
def me(user: User = Depends(current_user)) -> User:
    return user


@router.post("/logout", status_code=204)
def logout(response: Response, user: User = Depends(current_user), c: Container = Depends(get_container)) -> Response:
    c.auth.logout(user.id)  # invalidates all of this user's existing tokens
    response.delete_cookie(key="access_token")
    return response


@router.delete("/me", status_code=200)
def delete_account(
    response: Response,
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
) -> dict[str, str]:
    """149. P1 Hapus akun pengguna secara permanen beserta semua dokumen dan riwayatnya."""
    storage_keys = c.auth.delete_account(user.id)
    # Clean up physical files from storage
    for key in storage_keys:
        try:
            c.documents._storage.delete(key)
        except Exception:
            pass
    response.delete_cookie(key="access_token")
    return {"message": "Akun dan seluruh dokumen/riwayat percakapan Anda telah berhasil dihapus secara permanen."}


@router.get("/me/export")
def export_user_data(
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
) -> Response:
    """150. P1 Ekspor semua data pengguna (profil, metadata dokumen, riwayat chat) sesuai kepatuhan UU PDP/GDPR."""
    import json
    from datetime import datetime, timezone

    data = c.auth.export_data(user.id)
    content = json.dumps(data, indent=2, ensure_ascii=False)
    filename = f"knowly-user-data-{user.email.split('@')[0]}-{datetime.now(timezone.utc).strftime('%Y%m%d')}.json"
    return Response(
        content=content,
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "private, no-store",
        },
    )
