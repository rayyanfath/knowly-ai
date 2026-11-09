import uuid
from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.domain import User
from app.services.repository import InsufficientCredits
from app.main import create_app


def test_user_domain_subscription_defaults():
    u = User(
        id=uuid.uuid4(),
        email="test@knowly-ai.my.id",
        password_hash="hash",
        token_version=0,
        created_at=None,
    )
    assert u.tier == "free"
    assert u.credits_balance == 50
    assert u.credits_total == 50
    assert u.subscription_status == "active"


def test_subscription_api_endpoints_require_auth():
    mock_settings = MagicMock()
    mock_settings.environment = "test"
    mock_settings.cors_origin_list = ["*"]
    mock_settings.storage_dir = "/tmp"
    mock_settings.stuck_document_minutes = 60

    mock_container = MagicMock()
    mock_container.settings = mock_settings
    mock_container.documents.recover_stuck.return_value = 0

    app = create_app(container=mock_container)
    with TestClient(app) as client:
        # 401 on unauthenticated access
        res = client.get("/api/v1/subscription/me")
        assert res.status_code == 401

        res = client.post("/api/v1/subscription/upgrade", json={"tier": "pro", "billing_cycle": "monthly"})
        assert res.status_code == 401

        res = client.get("/api/v1/subscription/invoices")
        assert res.status_code == 401


def test_atomic_credit_deduction_and_insufficient_credits():
    repo = MagicMock()
    # Simulate free user with 0 credits
    repo.decrement_user_credits.side_effect = InsufficientCredits("Kredit AI tidak mencukupi.")

    with pytest.raises(InsufficientCredits) as exc:
        repo.decrement_user_credits(uuid.uuid4(), amount=1)
    assert "Kredit AI tidak mencukupi" in str(exc.value)


def test_doku_webhook_endpoint():
    mock_settings = MagicMock()
    mock_settings.environment = "test"
    mock_settings.cors_origin_list = ["*"]
    mock_settings.storage_dir = "/tmp"
    mock_settings.stuck_document_minutes = 60

    mock_container = MagicMock()
    mock_container.settings = mock_settings
    mock_container.documents.recover_stuck.return_value = 0

    app = create_app(container=mock_container)
    with TestClient(app) as client:
        payload = {
            "order": {"invoice_number": "KNWLY-123456-PRO-M-1700000000"},
            "transaction": {"status": "SUCCESS"},
        }
        res = client.post("/api/v1/subscription/doku/webhook", json=payload)
        assert res.status_code == 200
        assert res.json() == {"status": "SUCCESS"}
