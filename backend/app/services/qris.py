"""QRIS (Quick Response Code Indonesian Standard) Engine.

Compliant with ASPI / Bank Indonesia specifications (EMVCo Merchant-Presented Mode).
Includes TLV payload generation, CRC-16/CCITT-FALSE calculation, static-to-dynamic
conversion, full recursive TLV parsing with CRC validation, QR image generation,
and 10-minute session lifecycle with automatic expiry and rotation.
"""

from __future__ import annotations

import base64
from dataclasses import dataclass, field
from io import BytesIO
import re
import time
from typing import Any, Callable
import uuid
import qrcode
from qrcode.constants import ERROR_CORRECT_M

# ---------------------------------------------------------------------------
# Constants & Enums
# ---------------------------------------------------------------------------

ALLOWED_CRITERIA = {"UMI", "UKE", "UME", "UBE", "URE"}
DEFAULT_TTL_SECONDS = 600  # 10 minutes


class QRISError(ValueError):
    """Base exception for QRIS validation and parsing errors."""


class QRISValidationError(QRISError):
    """Raised when QRIS payload input parameters violate specifications."""


class QRISParseError(QRISError):
    """Raised when parsing an invalid QRIS TLV string."""


class QRISExpiredError(QRISError):
    """Raised when attempting to pay an expired QR session."""


class QRISDoublePaymentError(QRISError):
    """Raised when an order or QR session is paid more than once."""


# ---------------------------------------------------------------------------
# 1. CRC-16 / CCITT-FALSE Implementation
# ---------------------------------------------------------------------------


def crc16_ccitt(payload: str) -> str:
    """Calculate CRC-16/CCITT-FALSE checksum.

    Specification:
    - Polynomial: 0x1021 (x^16 + x^12 + x^5 + 1)
    - Initial Value: 0xFFFF
    - RefIn: False
    - RefOut: False
    - XorOut: 0x0000
    - Output: 4 uppercase hexadecimal characters.
    """
    crc = 0xFFFF
    for byte in payload.encode("utf-8"):
        crc ^= (byte << 8) & 0xFFFF
        for _ in range(8):
            if crc & 0x8000:
                crc = ((crc << 1) ^ 0x1021) & 0xFFFF
            else:
                crc = (crc << 1) & 0xFFFF
    return f"{crc:04X}"


# ---------------------------------------------------------------------------
# 2. TLV Helpers
# ---------------------------------------------------------------------------


def format_tlv(tag: str | int, value: str) -> str:
    """Format single TLV element: 2-digit tag + 2-digit byte length + value."""
    tag_str = f"{int(tag):02d}" if isinstance(tag, int) or tag.isdigit() else str(tag)
    val_bytes = value.encode("utf-8")
    length = len(val_bytes)
    if length > 99:
        raise QRISValidationError(f"Tag {tag_str} value exceeds maximum length 99 (got {length}).")
    return f"{tag_str}{length:02d}{value}"


def build_nested_tlv(sub_tags: dict[str, str]) -> str:
    """Format dictionary of sub-tags into a concatenated TLV string in ascending order."""
    sorted_keys = sorted(sub_tags.keys(), key=lambda k: int(k) if k.isdigit() else k)
    return "".join(format_tlv(k, sub_tags[k]) for k in sorted_keys if sub_tags[k] is not None)


# ---------------------------------------------------------------------------
# 3. Input Validation
# ---------------------------------------------------------------------------


def validate_qris_input(data: dict[str, Any]) -> None:
    """Validate input fields according to Bank Indonesia / ASPI specifications."""
    name = data.get("merchant_name")
    if not name or not isinstance(name, str) or len(name) > 25:
        raise QRISValidationError("merchant_name is required and must not exceed 25 characters.")

    city = data.get("merchant_city")
    if not city or not isinstance(city, str) or len(city) > 15:
        raise QRISValidationError("merchant_city is required and must not exceed 15 characters.")

    mcc = str(data.get("merchant_category_code", ""))
    if not mcc.isdigit() or len(mcc) != 4:
        raise QRISValidationError("merchant_category_code (MCC) must be exactly 4 digits.")

    criteria = data.get("merchant_criteria")
    if criteria not in ALLOWED_CRITERIA:
        raise QRISValidationError(f"merchant_criteria must be one of {sorted(ALLOWED_CRITERIA)} (got {criteria}).")

    mode = data.get("mode", "dynamic").lower()
    if mode not in ("static", "dynamic"):
        raise QRISValidationError("mode must be 'static' or 'dynamic'.")

    if mode == "dynamic":
        amount = data.get("amount")
        if amount is None:
            raise QRISValidationError("amount is required for dynamic QRIS.")
        try:
            amt_float = float(amount)
            if amt_float <= 0:
                raise ValueError
        except (ValueError, TypeError):
            raise QRISValidationError("amount must be a positive numeric value.")

    fee_type = data.get("fee_type")
    if fee_type and fee_type not in ("none", "fixed", "percentage"):
        raise QRISValidationError("fee_type must be 'none', 'fixed', or 'percentage'.")


# ---------------------------------------------------------------------------
# 4. Payload Generator
# ---------------------------------------------------------------------------


def build_qris_payload(data: dict[str, Any]) -> str:
    """Build a complete QRIS EMVCo payload with ascending tags and CRC-16 checksum."""
    validate_qris_input(data)

    tags: dict[str, str] = {}

    # Tag 00: Payload Format Indicator (Fixed "01")
    tags["00"] = "01"

    # Tag 01: Point of Initiation Method ("11" = static, "12" = dynamic)
    mode = data.get("mode", "dynamic").lower()
    tags["01"] = "12" if mode == "dynamic" else "11"

    criteria = data["merchant_criteria"]

    # Tag 26: Merchant Account Information (Acquirer / Domestic PJSP)
    if data.get("acquirer_gui_and_merchant_pan"):
        acq = data["acquirer_gui_and_merchant_pan"]
        sub_26 = {
            "00": acq.get("gui", "ID.CO.DOKU.WWW"),
            "01": acq.get("pan", "9360000000000000"),
            "02": acq.get("merchant_id", "00000001"),
            "03": criteria,
        }
        tags["26"] = build_nested_tlv(sub_26)

    # Tag 51: Merchant Account Information (National Domestic QRIS)
    nmid = data.get("nmid", "ID1024889201992")
    sub_51 = {
        "00": "ID.CO.QRIS.WWW",
        "02": nmid,
        "03": criteria,
    }
    tags["51"] = build_nested_tlv(sub_51)

    # Tag 52: Merchant Category Code (4 digits)
    tags["52"] = str(data["merchant_category_code"])

    # Tag 53: Transaction Currency (360 = IDR)
    tags["53"] = "360"

    # Tag 54: Transaction Amount (dynamic only)
    if mode == "dynamic":
        amt = data["amount"]
        # Format without thousand separators; format integers without decimal if whole
        if isinstance(amt, (int, float)):
            tags["54"] = f"{amt:.2f}".rstrip("0").rstrip(".") if isinstance(amt, float) else str(amt)
        else:
            tags["54"] = str(amt).strip()

    # Tag 55/56/57: Convenience Fee / Tip (optional)
    fee_type = data.get("fee_type", "none")
    if fee_type == "fixed" and data.get("fee_value") is not None:
        tags["55"] = "01"
        fee_val = data["fee_value"]
        tags["56"] = f"{fee_val:.2f}".rstrip("0").rstrip(".") if isinstance(fee_val, float) else str(fee_val)
    elif fee_type == "percentage" and data.get("fee_value") is not None:
        tags["55"] = "02"
        pct_val = data["fee_value"]
        tags["57"] = f"{pct_val:.2f}".rstrip("0").rstrip(".") if isinstance(pct_val, float) else str(pct_val)

    # Tag 58: Country Code (ID)
    tags["58"] = "ID"

    # Tag 59: Merchant Name (max 25)
    tags["59"] = data["merchant_name"][:25]

    # Tag 60: Merchant City (max 15)
    tags["60"] = data["merchant_city"][:15]

    # Tag 61: Postal Code (optional)
    if data.get("postal_code"):
        tags["61"] = str(data["postal_code"])[:10]

    # Tag 62: Additional Data Field (Template)
    sub_62: dict[str, str] = {}
    if data.get("bill_number"):
        sub_62["01"] = str(data["bill_number"])[:25]
    if data.get("store_label"):
        sub_62["03"] = str(data["store_label"])[:25]
    if data.get("reference_label"):
        sub_62["05"] = str(data["reference_label"])[:25]
    if data.get("terminal_label"):
        sub_62["07"] = str(data["terminal_label"])[:25]
    if sub_62:
        tags["62"] = build_nested_tlv(sub_62)

    # Concatenate all tags in strictly ascending numerical order
    sorted_tags = sorted(tags.keys(), key=lambda t: int(t))
    raw_payload = "".join(format_tlv(t, tags[t]) for t in sorted_tags)

    # Append Tag 63 (CRC template: 6304) and compute checksum
    payload_to_crc = raw_payload + "6304"
    crc = crc16_ccitt(payload_to_crc)
    return payload_to_crc + crc


# ---------------------------------------------------------------------------
# 5. TLV Parser & CRC Validator
# ---------------------------------------------------------------------------


def parse_tlv_string(tlv_str: str) -> dict[str, str]:
    """Parse a raw TLV string into a dict of {tag: value}."""
    result: dict[str, str] = {}
    idx = 0
    length = len(tlv_str)
    while idx < length:
        if idx + 4 > length:
            raise QRISParseError(f"Incomplete TLV header at position {idx}.")
        tag = tlv_str[idx : idx + 2]
        try:
            val_len = int(tlv_str[idx + 2 : idx + 4])
        except ValueError as exc:
            raise QRISParseError(f"Invalid length field '{tlv_str[idx+2:idx+4]}' for tag {tag}.") from exc

        val_start = idx + 4
        val_end = val_start + val_len
        if val_end > length:
            raise QRISParseError(f"Tag {tag} declares length {val_len}, but only {length - val_start} bytes remain.")
        val = tlv_str[val_start:val_end]
        result[tag] = val
        idx = val_end
    return result


def parse_qris(payload: str) -> dict[str, Any]:
    """Parse complete QRIS payload string, validate CRC, and expand nested tags."""
    if len(payload) < 8:
        raise QRISParseError("QRIS payload is too short.")

    # Validate CRC (tag 63)
    if "6304" not in payload:
        raise QRISParseError("Tag 63 (CRC) missing or malformed.")

    tag63_idx = payload.rfind("6304")
    calculated_crc = crc16_ccitt(payload[: tag63_idx + 4])
    provided_crc = payload[tag63_idx + 4 : tag63_idx + 8].upper()
    crc_valid = calculated_crc == provided_crc

    raw_tags = parse_tlv_string(payload)

    parsed: dict[str, Any] = {
        "raw": raw_tags,
        "crc": provided_crc,
        "calculated_crc": calculated_crc,
        "crc_valid": crc_valid,
    }

    # Expand nested sub-tags for tags 26, 51, and 62
    for nested_tag in ("26", "51", "62"):
        if nested_tag in raw_tags:
            try:
                parsed[f"sub_{nested_tag}"] = parse_tlv_string(raw_tags[nested_tag])
            except QRISParseError:
                parsed[f"sub_{nested_tag}"] = raw_tags[nested_tag]

    return parsed


# ---------------------------------------------------------------------------
# 6. Static to Dynamic Conversion
# ---------------------------------------------------------------------------


def static_to_dynamic(
    static_payload: str,
    amount: int | float | str,
    fee_type: str = "none",
    fee_value: int | float | None = None,
    reference_label: str | None = None,
) -> str:
    """Convert a static QRIS payload into a dynamic payload.

    - Changes tag 01 from "11" to "12".
    - Inserts tag 54 (amount), tag 55/56/57 (if fee specified).
    - Optionally updates/inserts tag 62 sub-tag 05 (reference label / qr_id).
    - Preserves tag order in strictly ascending sequence.
    - Strips old CRC, recomputes new CRC.
    """
    parsed = parse_qris(static_payload)
    if not parsed["crc_valid"]:
        raise QRISValidationError("Static payload has invalid CRC checksum.")

    tags = dict(parsed["raw"])
    # Strip existing CRC
    tags.pop("63", None)

    # Change Tag 01 to dynamic ("12")
    tags["01"] = "12"

    # Format amount
    if isinstance(amount, (int, float)):
        if amount <= 0:
            raise QRISValidationError("Amount must be positive.")
        amt_str = f"{amount:.2f}".rstrip("0").rstrip(".") if isinstance(amount, float) else str(amount)
    else:
        amt_str = str(amount).strip()
    tags["54"] = amt_str

    # Handle Fee
    if fee_type == "fixed" and fee_value is not None:
        tags["55"] = "01"
        tags["56"] = f"{fee_value:.2f}".rstrip("0").rstrip(".") if isinstance(fee_value, float) else str(fee_value)
        tags.pop("57", None)
    elif fee_type == "percentage" and fee_value is not None:
        tags["55"] = "02"
        tags["57"] = f"{fee_value:.2f}".rstrip("0").rstrip(".") if isinstance(fee_value, float) else str(fee_value)
        tags.pop("56", None)
    else:
        tags.pop("55", None)
        tags.pop("56", None)
        tags.pop("57", None)

    # Update Tag 62 reference label if provided
    if reference_label:
        sub_62 = parse_tlv_string(tags.get("62", "")) if "62" in tags else {}
        sub_62["05"] = str(reference_label)[:25]
        tags["62"] = build_nested_tlv(sub_62)

    # Rebuild in ascending order
    sorted_tags = sorted(tags.keys(), key=lambda t: int(t))
    new_raw = "".join(format_tlv(t, tags[t]) for t in sorted_tags)
    new_to_crc = new_raw + "6304"
    new_crc = crc16_ccitt(new_to_crc)
    return new_to_crc + new_crc


# ---------------------------------------------------------------------------
# 7. QR Image Renderer
# ---------------------------------------------------------------------------


def generate_qr_image(payload: str, path: str | None = None) -> bytes:
    """Render QRIS payload into PNG image bytes with quiet zone >= 4 modules (Error Correction M)."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_M,
        box_size=10,
        border=4,  # EMVCo/ASPI standard minimum 4 modules quiet zone
    )
    qr.add_data(payload)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buf = BytesIO()
    img.save(buf, format="PNG")
    png_bytes = buf.getvalue()

    if path:
        with open(path, "wb") as f:
            f.write(png_bytes)

    return png_bytes


def generate_qr_base64(payload: str) -> str:
    """Generate Base64 encoded data URI for embedding in HTML / React img tags."""
    png_bytes = generate_qr_image(payload)
    return "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")


# ---------------------------------------------------------------------------
# 8. QR Session Model & QRManager (Expiry & Rotation)
# ---------------------------------------------------------------------------


@dataclass
class QRSession:
    qr_id: str
    order_id: str
    amount: float
    payload: str
    created_at: float
    expires_at: float
    status: str = "ACTIVE"  # ACTIVE | PAID | EXPIRED
    refund_flag: bool = False
    paid_at: float | None = None

    @property
    def is_expired(self) -> bool:
        return self.status == "EXPIRED"


class QRManager:
    """Manages QRIS dynamic sessions, 10-minute expiry, automatic rotation,

    and double-payment prevention.
    """

    def __init__(
        self,
        merchant_name: str = "KNOWLY AI INDONESIA",
        merchant_city: str = "JAKARTA",
        mcc: str = "5734",
        nmid: str = "ID1024889201992",
        criteria: str = "UMI",
        ttl_seconds: int = DEFAULT_TTL_SECONDS,
        grace_seconds: int = 0,
        now_fn: Callable[[], float] = time.time,
    ) -> None:
        self.merchant_name = merchant_name
        self.merchant_city = merchant_city
        self.mcc = mcc
        self.nmid = nmid
        self.criteria = criteria
        self.ttl_seconds = ttl_seconds
        self.grace_seconds = grace_seconds
        self.now_fn = now_fn

        # Storage: in-memory maps (can be easily adapted to Redis)
        self._sessions_by_qr_id: dict[str, QRSession] = {}
        self._active_qr_by_order: dict[str, str] = {}  # order_id -> qr_id
        self._order_paid: set[str] = set()

    def issue(self, order_id: str, amount: float | int) -> QRSession:
        """Issue a new dynamic QR session.

        Marks any existing ACTIVE session for the same order_id as EXPIRED.
        """
        now = self.now_fn()

        # Expire existing active session for this order
        old_qr_id = self._active_qr_by_order.get(order_id)
        if old_qr_id and old_qr_id in self._sessions_by_qr_id:
            old_sess = self._sessions_by_qr_id[old_qr_id]
            if old_sess.status == "ACTIVE":
                old_sess.status = "EXPIRED"

        # Unique QR ID (alphanumeric, max 25 chars)
        short_id = uuid.uuid4().hex[:16].upper()
        qr_id = f"QR{short_id}"

        # Build payload with qr_id in tag 62 sub-tag 05
        payload = build_qris_payload(
            {
                "merchant_name": self.merchant_name,
                "merchant_city": self.merchant_city,
                "merchant_category_code": self.mcc,
                "nmid": self.nmid,
                "merchant_criteria": self.criteria,
                "mode": "dynamic",
                "amount": amount,
                "reference_label": qr_id,
                "bill_number": order_id[:25],
            }
        )

        session = QRSession(
            qr_id=qr_id,
            order_id=order_id,
            amount=float(amount),
            payload=payload,
            created_at=now,
            expires_at=now + self.ttl_seconds,
            status="ACTIVE",
        )

        self._sessions_by_qr_id[qr_id] = session
        self._active_qr_by_order[order_id] = qr_id
        return session

    def get_current(self, order_id: str, amount: float | int | None = None) -> QRSession:
        """Get the current active session for an order_id.

        If expired, automatically rotates by issuing a new session.
        """
        qr_id = self._active_qr_by_order.get(order_id)
        now = self.now_fn()

        if qr_id and qr_id in self._sessions_by_qr_id:
            sess = self._sessions_by_qr_id[qr_id]
            if sess.status == "ACTIVE" and now < (sess.expires_at + self.grace_seconds):
                return sess

        # If expired or not present, issue a fresh one
        target_amount = amount if amount is not None else (self._sessions_by_qr_id[qr_id].amount if qr_id else 15000.0)
        return self.issue(order_id, target_amount)

    def is_valid(self, qr_id: str) -> bool:
        """Check if QR is valid: must be ACTIVE and not past expires_at + grace."""
        sess = self._sessions_by_qr_id.get(qr_id)
        if not sess:
            return False
        if sess.status != "ACTIVE":
            return False
        now = self.now_fn()
        return now < (sess.expires_at + self.grace_seconds)

    def handle_payment_callback(self, qr_id: str, paid_amount: float | int) -> dict[str, Any]:
        """Handle incoming payment callback from PJSP / Bank.

        - Rejects expired QR codes.
        - Detects double payments and flags for refund.
        """
        sess = self._sessions_by_qr_id.get(qr_id)
        if not sess:
            raise QRISValidationError(f"QR session '{qr_id}' not found.")

        now = self.now_fn()

        # Check for double payment on the same order
        if sess.order_id in self._order_paid or sess.status == "PAID":
            sess.refund_flag = True
            raise QRISDoublePaymentError(
                f"Order '{sess.order_id}' was already paid. Flagged for refund: amount={paid_amount}."
            )

        # Check expiry
        if sess.status == "EXPIRED" or now >= (sess.expires_at + self.grace_seconds):
            sess.status = "EXPIRED"
            raise QRISExpiredError(
                f"QR '{qr_id}' has expired at {sess.expires_at} (current: {now}). Payment rejected."
            )

        # Check amount
        if float(paid_amount) < sess.amount:
            raise QRISValidationError(
                f"Paid amount {paid_amount} is less than required amount {sess.amount}."
            )

        # Mark paid
        sess.status = "PAID"
        sess.paid_at = now
        self._order_paid.add(sess.order_id)

        return {
            "status": "SUCCESS",
            "qr_id": sess.qr_id,
            "order_id": sess.order_id,
            "amount": sess.amount,
            "paid_amount": float(paid_amount),
            "paid_at": now,
        }
