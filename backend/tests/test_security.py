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


def test_rate_limiter_cleanup_prevents_memory_leak():
    now = [100.0]
    limiter = SlidingWindowLimiter(clock=lambda: now[0], max_keys=5)
    for i in range(10):
        limiter.allow(f"ip_{i}", 5, 60)

    # Trigger time advancing past window and cleanup
    now[0] = 200.0
    limiter.allow("ip_new", 5, 60)
    # Old keys should have been purged during cleanup
    assert len(limiter._hits) <= 5


def test_executable_magic_bytes_rejected():
    from app.rag.extraction import validate_document_bytes, ExtractionError

    # PE Executable (MZ)
    with pytest.raises(ExtractionError, match="dilarang"):
        validate_document_bytes(b"MZ\x90\x00\x03\x00\x00\x00", "test.exe", 1000)

    # Linux ELF
    with pytest.raises(ExtractionError, match="dilarang"):
        validate_document_bytes(b"\x7fELF\x02\x01\x01\x00", "test.bin", 1000)

    # Java Class
    with pytest.raises(ExtractionError, match="dilarang"):
        validate_document_bytes(b"\xca\xfe\xba\xbe\x00\x00\x00\x34", "test.class", 1000)

    # Mach-O
    with pytest.raises(ExtractionError, match="dilarang"):
        validate_document_bytes(b"\xfe\xed\xfa\xce\x00\x00\x00", "test.macho", 1000)


def test_safe_xml_parse_rejects_xxe():
    from app.rag.extraction import _safe_xml_parse, ExtractionError

    malicious_xml = b'<?xml version="1.0"?><!DOCTYPE test [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]><root>&xxe;</root>'
    with pytest.raises(ExtractionError, match="DTD/ENTITY"):
        _safe_xml_parse(malicious_xml)

    safe_xml = b'<?xml version="1.0"?><root><text>Hello World</text></root>'
    tree = _safe_xml_parse(safe_xml)
    assert tree.find("text").text == "Hello World"


def test_oauth_redirect_uri_validation():
    from fastapi import HTTPException
    from app.api.auth import _validate_oauth_redirect_uri

    allowed = ["http://localhost:3000", "https://www.knowly-ai.my.id", "https://knowly-ai.my.id"]

    # Allowed origins
    _validate_oauth_redirect_uri("https://www.knowly-ai.my.id/auth/callback", allowed)
    _validate_oauth_redirect_uri("http://localhost:3000/auth/callback", allowed)
    _validate_oauth_redirect_uri("https://knowly-ai.my.id/callback", allowed)

    # Disallowed attacker origins
    with pytest.raises(HTTPException) as exc1:
        _validate_oauth_redirect_uri("https://attacker.com/steal-token", allowed)
    assert exc1.value.status_code == 400

    with pytest.raises(HTTPException) as exc2:
        _validate_oauth_redirect_uri("javascript:alert(1)", allowed)
    assert exc2.value.status_code == 400


def test_turnstile_production_enforcement():
    import asyncio
    from fastapi import HTTPException
    from app.api.auth import _check_turnstile

    # In development: dummy token is allowed
    asyncio.run(_check_turnstile("XXXX.DUMMY.TOKEN", None, "127.0.0.1", environment="development"))

    # In production: dummy token is strictly rejected
    with pytest.raises(HTTPException) as exc:
        asyncio.run(_check_turnstile("XXXX.DUMMY.TOKEN", "some_secret", "127.0.0.1", environment="production"))
    assert exc.value.status_code == 400
    assert "tidak diizinkan" in exc.value.detail
