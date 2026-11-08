import uuid

import jwt
import pytest

from app.core.errors import Unauthorized
from app.core.rate_limit import SlidingWindowLimiter
from app.core.security import (
    create_access_token,
    create_password_reset_token,
    decode_access_token,
    decode_password_reset_token,
    hash_password,
    verify_password,
)

SECRET = "s" * 40


def test_password_hash_roundtrip_and_uniqueness():
    h1, h2 = hash_password("correct horse"), hash_password("correct horse")
    assert h1 != h2  # per-hash salt
    assert verify_password("correct horse", h1)
    assert not verify_password("wrong", h1)
    assert "correct horse" not in h1


def test_verify_password_rejects_garbage_hash():
    assert not verify_password("x", "not-a-hash")
    assert not verify_password("x", "bcrypt$1$2$3$4$5")


def test_token_roundtrip():
    uid = uuid.uuid4()
    token = create_access_token(uid, 3, SECRET, 5)
    assert decode_access_token(token, SECRET) == (uid, 3)


def test_token_wrong_secret_expired_and_alg_none_rejected():
    uid = uuid.uuid4()
    with pytest.raises(Unauthorized):
        decode_access_token(create_access_token(uid, 0, SECRET, 5), "o" * 40)
    with pytest.raises(Unauthorized):
        decode_access_token(create_access_token(uid, 0, SECRET, -1), SECRET)
    unsigned = jwt.encode({"sub": str(uid), "tv": 0, "exp": 9999999999}, None, algorithm="none")
    with pytest.raises(Unauthorized):
        decode_access_token(unsigned, SECRET)
    with pytest.raises(Unauthorized):
        decode_access_token("garbage", SECRET)


def test_rate_limiter_window():
    now = [0.0]
    limiter = SlidingWindowLimiter(clock=lambda: now[0])
    assert all(limiter.allow("k", 3, 60) for _ in range(3))
    assert not limiter.allow("k", 3, 60)
    assert limiter.allow("other", 3, 60)  # separate key
    now[0] = 61.0
    assert limiter.allow("k", 3, 60)


def test_password_reset_token_roundtrip_and_validation():
    uid = uuid.uuid4()
    token = create_password_reset_token(uid, 2, SECRET, expires_minutes=15)
    assert decode_password_reset_token(token, SECRET) == (uid, 2)

    # Access token cannot be used as password reset token
    access_tok = create_access_token(uid, 2, SECRET, expires_minutes=15)
    with pytest.raises(Unauthorized):
        decode_password_reset_token(access_tok, SECRET)

    # Expired reset token is rejected
    expired_tok = create_password_reset_token(uid, 2, SECRET, expires_minutes=-1)
    with pytest.raises(Unauthorized):
        decode_password_reset_token(expired_tok, SECRET)


def test_auth_service_password_reset_flow():
    import asyncio
    from tests.fakes import InMemoryRepository
    from app.services.auth import AuthService

    async def run():
        repo = InMemoryRepository()
        auth = AuthService(repo, SECRET, 60)
        user = auth.register("user@example.com", "OldPassword123")

        # Request password reset
        await auth.request_password_reset("user@example.com", "https://example.com", resend_api_key=None)

        # Valid reset token
        token = create_password_reset_token(user.id, user.token_version, SECRET, expires_minutes=15)
        auth.reset_password(token, "NewPassword456")

        # Verify user can login with new password and cannot login with old password
        tok_new = auth.login("user@example.com", "NewPassword456")
        assert tok_new is not None
        with pytest.raises(Unauthorized):
            auth.login("user@example.com", "OldPassword123")

        # Reset token cannot be reused because token_version was incremented
        with pytest.raises(Unauthorized):
            auth.reset_password(token, "AnotherPassword789")

    asyncio.run(run())
