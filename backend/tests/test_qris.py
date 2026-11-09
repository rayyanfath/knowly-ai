"""Unit tests for QRIS payload engine, parser, validator, and QRManager."""

import pytest
from app.services.qris import (
    QRISDoublePaymentError,
    QRISExpiredError,
    QRISParseError,
    QRISValidationError,
    QRManager,
    build_qris_payload,
    crc16_ccitt,
    generate_qr_image,
    parse_qris,
    static_to_dynamic,
)


# ---------------------------------------------------------------------------
# 1. CRC16 / CCITT-FALSE Tests
# ---------------------------------------------------------------------------


def test_crc16_standard_vector():
    """Verify standard test vector '123456789' yields 0x29B1."""
    assert crc16_ccitt("123456789") == "29B1"


def test_crc16_empty_string():
    assert crc16_ccitt("") == "FFFF"


# ---------------------------------------------------------------------------
# 2. Static & Dynamic Payload Generation
# ---------------------------------------------------------------------------


def test_build_static_payload():
    data = {
        "merchant_name": "KNOWLY AI STORE",
        "merchant_city": "JAKARTA",
        "merchant_category_code": "5734",
        "nmid": "ID1024889201992",
        "merchant_criteria": "UMI",
        "mode": "static",
        "postal_code": "12950",
    }
    payload = build_qris_payload(data)
    assert payload.startswith("000201010211")  # Tag 00=01, Tag 01=11 (static)
    assert "5802ID" in payload
    assert "5303360" in payload
    assert "54" not in payload  # Static must NOT have tag 54 (amount)

    parsed = parse_qris(payload)
    assert parsed["crc_valid"] is True
    assert parsed["raw"]["01"] == "11"
    assert parsed["raw"]["59"] == "KNOWLY AI STORE"
    assert parsed["raw"]["60"] == "JAKARTA"
    assert parsed["raw"]["52"] == "5734"


def test_build_dynamic_payload():
    data = {
        "merchant_name": "KNOWLY AI INDONESIA",
        "merchant_city": "JAKARTA",
        "merchant_category_code": "5734",
        "nmid": "ID1024889201992",
        "merchant_criteria": "UMI",
        "mode": "dynamic",
        "amount": 15000,
        "reference_label": "ORDER-991",
        "bill_number": "BILL-100",
    }
    payload = build_qris_payload(data)
    assert "010212" in payload  # Tag 01=12 (dynamic)
    assert "540515000" in payload  # Tag 54 = 15000

    parsed = parse_qris(payload)
    assert parsed["crc_valid"] is True
    assert parsed["raw"]["01"] == "12"
    assert parsed["raw"]["54"] == "15000"
    assert "sub_62" in parsed
    assert parsed["sub_62"]["05"] == "ORDER-991"
    assert parsed["sub_62"]["01"] == "BILL-100"


def test_dynamic_payload_with_convenience_fee():
    data = {
        "merchant_name": "KNOWLY AI",
        "merchant_city": "JAKARTA",
        "merchant_category_code": "5734",
        "nmid": "ID1024889201992",
        "merchant_criteria": "UMI",
        "mode": "dynamic",
        "amount": 25000,
        "fee_type": "fixed",
        "fee_value": 1500,
    }
    payload = build_qris_payload(data)
    parsed = parse_qris(payload)
    assert parsed["crc_valid"] is True
    assert parsed["raw"]["55"] == "01"
    assert parsed["raw"]["56"] == "1500"


# ---------------------------------------------------------------------------
# 3. Static to Dynamic Conversion
# ---------------------------------------------------------------------------


def test_static_to_dynamic_conversion():
    static_data = {
        "merchant_name": "KNOWLY STATIC",
        "merchant_city": "JAKARTA",
        "merchant_category_code": "5734",
        "nmid": "ID1024889201992",
        "merchant_criteria": "UMI",
        "mode": "static",
    }
    static_payload = build_qris_payload(static_data)
    assert "54" not in static_payload

    # Convert to dynamic
    dynamic_payload = static_to_dynamic(
        static_payload,
        amount=15000,
        fee_type="fixed",
        fee_value=500,
        reference_label="TX-007",
    )

    parsed = parse_qris(dynamic_payload)
    assert parsed["crc_valid"] is True
    assert parsed["raw"]["01"] == "12"
    assert parsed["raw"]["54"] == "15000"
    assert parsed["raw"]["55"] == "01"
    assert parsed["raw"]["56"] == "500"
    assert parsed["sub_62"]["05"] == "TX-007"

    # Verify tags appear in strictly ascending order
    raw_keys = [int(k) for k in parsed["raw"].keys()]
    assert raw_keys == sorted(raw_keys)


# ---------------------------------------------------------------------------
# 4. CRC Validation Pass and Fail
# ---------------------------------------------------------------------------


def test_crc_validation_pass_and_fail():
    data = {
        "merchant_name": "TEST MERCHANT",
        "merchant_city": "BANDUNG",
        "merchant_category_code": "5411",
        "nmid": "ID1024889201992",
        "merchant_criteria": "UKE",
        "mode": "dynamic",
        "amount": 50000,
    }
    payload = build_qris_payload(data)
    parsed = parse_qris(payload)
    assert parsed["crc_valid"] is True

    # Corrupt one character in the CRC itself
    corrupted_crc = "0000" if payload[-4:] != "0000" else "FFFF"
    corrupted_payload = payload[:-4] + corrupted_crc
    corrupted_parsed = parse_qris(corrupted_payload)
    assert corrupted_parsed["crc_valid"] is False


# ---------------------------------------------------------------------------
# 5. Input Validation
# ---------------------------------------------------------------------------


def test_invalid_merchant_name_length():
    with pytest.raises(QRISValidationError, match="merchant_name"):
        build_qris_payload(
            {
                "merchant_name": "A" * 26,  # max is 25
                "merchant_city": "JAKARTA",
                "merchant_category_code": "5734",
                "merchant_criteria": "UMI",
                "mode": "dynamic",
                "amount": 10000,
            }
        )


def test_invalid_mcc():
    with pytest.raises(QRISValidationError, match="merchant_category_code"):
        build_qris_payload(
            {
                "merchant_name": "KNOWLY",
                "merchant_city": "JAKARTA",
                "merchant_category_code": "ABC",  # must be 4 digits
                "merchant_criteria": "UMI",
                "mode": "dynamic",
                "amount": 10000,
            }
        )


def test_invalid_criteria():
    with pytest.raises(QRISValidationError, match="merchant_criteria"):
        build_qris_payload(
            {
                "merchant_name": "KNOWLY",
                "merchant_city": "JAKARTA",
                "merchant_category_code": "5734",
                "merchant_criteria": "INVALID",
                "mode": "dynamic",
                "amount": 10000,
            }
        )


def test_invalid_amount_for_dynamic():
    with pytest.raises(QRISValidationError, match="amount"):
        build_qris_payload(
            {
                "merchant_name": "KNOWLY",
                "merchant_city": "JAKARTA",
                "merchant_category_code": "5734",
                "merchant_criteria": "UMI",
                "mode": "dynamic",
                "amount": -500,
            }
        )


# ---------------------------------------------------------------------------
# 6. QR Image Generation
# ---------------------------------------------------------------------------


def test_generate_qr_image():
    data = {
        "merchant_name": "KNOWLY AI",
        "merchant_city": "JAKARTA",
        "merchant_category_code": "5734",
        "merchant_criteria": "UMI",
        "mode": "dynamic",
        "amount": 15000,
    }
    payload = build_qris_payload(data)
    img_bytes = generate_qr_image(payload)
    assert len(img_bytes) > 500
    # PNG signature check: \x89PNG\r\n\x1a\n
    assert img_bytes.startswith(b"\x89PNG\r\n\x1a\n")


# ---------------------------------------------------------------------------
# 7. QR Expiry & Rotation Tests (QRManager with Fake Clock)
# ---------------------------------------------------------------------------


class FakeClock:
    def __init__(self, initial_time: float = 1000.0):
        self.time = initial_time

    def __call__(self) -> float:
        return self.time

    def advance(self, seconds: float):
        self.time += seconds


def test_qris_expiry_timing():
    clock = FakeClock(1000.0)
    mgr = QRManager(ttl_seconds=600, grace_seconds=0, now_fn=clock)

    session = mgr.issue(order_id="ORD-1", amount=15000)
    assert session.status == "ACTIVE"
    assert mgr.is_valid(session.qr_id) is True

    # At t = 599s: still valid
    clock.advance(599)
    assert mgr.is_valid(session.qr_id) is True

    # At t = 601s: expired
    clock.advance(2)
    assert mgr.is_valid(session.qr_id) is False


def test_rotation_produces_different_payload_and_valid_crc():
    clock = FakeClock(1000.0)
    mgr = QRManager(ttl_seconds=600, now_fn=clock)

    s1 = mgr.issue(order_id="ORD-2", amount=25000)
    clock.advance(601)  # expire s1

    s2 = mgr.get_current(order_id="ORD-2", amount=25000)
    assert s2.qr_id != s1.qr_id
    assert s2.payload != s1.payload
    assert s1.status == "EXPIRED"
    assert s2.status == "ACTIVE"

    # Both payloads must have valid CRC
    assert parse_qris(s1.payload)["crc_valid"] is True
    assert parse_qris(s2.payload)["crc_valid"] is True


def test_old_qr_rejected_after_rotation():
    clock = FakeClock(1000.0)
    mgr = QRManager(ttl_seconds=600, now_fn=clock)

    s1 = mgr.issue(order_id="ORD-3", amount=15000)
    s2 = mgr.issue(order_id="ORD-3", amount=15000)  # rotation for same order

    assert mgr.is_valid(s1.qr_id) is False
    assert mgr.is_valid(s2.qr_id) is True

    # Callback on old QR must be rejected
    with pytest.raises(QRISExpiredError):
        mgr.handle_payment_callback(s1.qr_id, 15000)


def test_payment_callback_on_expired_qr_rejected():
    clock = FakeClock(1000.0)
    mgr = QRManager(ttl_seconds=600, now_fn=clock)

    sess = mgr.issue(order_id="ORD-4", amount=15000)
    clock.advance(605)  # past 600s

    with pytest.raises(QRISExpiredError):
        mgr.handle_payment_callback(sess.qr_id, 15000)


def test_double_payment_detection():
    clock = FakeClock(1000.0)
    mgr = QRManager(ttl_seconds=600, now_fn=clock)

    sess = mgr.issue(order_id="ORD-5", amount=15000)
    # First payment succeeds
    res = mgr.handle_payment_callback(sess.qr_id, 15000)
    assert res["status"] == "SUCCESS"
    assert sess.status == "PAID"

    # Second payment on same QR raises double payment and flags refund
    with pytest.raises(QRISDoublePaymentError, match="Flagged for refund"):
        mgr.handle_payment_callback(sess.qr_id, 15000)

    assert sess.refund_flag is True
