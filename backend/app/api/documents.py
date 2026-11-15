import ipaddress
import os
import re
import socket
import uuid
from typing import Literal
from urllib.parse import quote, urlparse

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, File, Query, Response, UploadFile

from app.api.deps import Container, current_user, get_container, limit_by_user, limit_by_user_and_ip
from app.core.errors import PayloadTooLarge, ValidationFailed
from app.domain import Document, User
from app.schemas.api import DocumentListResponse, DocumentResponse, DocumentStatusResponse, UploadUrlRequest
from app.services.subscription_service import get_tier_limits
from app.services.url_ingestion import extract_webpage_article, fetch_youtube_content, is_youtube_url

router = APIRouter(prefix="/documents", tags=["documents"])

_CHUNK = 1024 * 1024

_BLOCKED_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("100.64.0.0/10"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("::/128"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
    ipaddress.ip_network("::ffff:0:0/96"),
]


def _validate_url(url: str) -> None:
    """Validate that *url* uses http(s) and does not resolve to a private/internal IP."""
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValidationFailed("Skema URL tidak valid. Hanya http dan https yang diizinkan.")

    hostname = parsed.hostname
    if not hostname:
        raise ValidationFailed("URL tidak memiliki hostname yang valid.")

    try:
        addrinfos = socket.getaddrinfo(hostname, None, proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        raise ValidationFailed(f"Tidak dapat meresolusi hostname: {hostname}")

    for family, _, _, _, sockaddr in addrinfos:
        ip = ipaddress.ip_address(sockaddr[0])
        for network in _BLOCKED_NETWORKS:
            if ip in network or (ip.ipv4_mapped and ip.ipv4_mapped in network):
                raise ValidationFailed("URL mengarah ke alamat jaringan internal yang tidak diizinkan.")


async def _safe_fetch_url(url: str, max_redirects: int = 5) -> tuple[bytes, str]:
    """Safely fetch URL content, re-validating each redirect target against SSRF blocked networks."""
    from urllib.parse import urljoin
    current_url = url
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
    }
    async with httpx.AsyncClient(follow_redirects=False, timeout=30.0, headers=headers) as client:
        for _ in range(max_redirects + 1):
            _validate_url(current_url)
            resp = await client.get(current_url)
            if resp.is_redirect:
                loc = resp.headers.get("location")
                if not loc:
                    break
                current_url = urljoin(current_url, loc)
                continue
            resp.raise_for_status()
            content_type = (resp.headers.get("content-type") or "").lower()
            return resp.content, content_type
    raise ValidationFailed("Terlalu banyak pengalihan URL (too many redirects).")


def _read_limited(file: UploadFile, max_bytes: int) -> bytes:
    """Reads at most max_bytes (+1 to detect overflow) so an oversized body is never fully loaded."""
    buf = bytearray()
    while True:
        part = file.file.read(_CHUNK)
        if not part:
            break
        buf.extend(part)
        if len(buf) > max_bytes:
            raise PayloadTooLarge(f"Ukuran file melebihi batas {max_bytes // (1024 * 1024)} MB.")
    return bytes(buf)


def _tier_max_bytes(tier: str) -> int:
    promo_free = os.getenv("PROMO_FREE_MODE", "true").lower() in ("true", "1", "yes")
    if promo_free:
        return 100 * 1024 * 1024
    limits = get_tier_limits(tier)
    return limits.max_file_size_mb * 1024 * 1024


def _check_upload_quota(user: User, c: Container) -> None:
    promo_free = os.getenv("PROMO_FREE_MODE", "true").lower() in ("true", "1", "yes")
    if promo_free:
        return
    tier = (user.tier or "free").lower()
    limits = get_tier_limits(tier)

    # Check total document count
    if limits.max_documents_total > 0:
        _, total = c.repo.list_documents(user.id, query=None, status=None, limit=1, offset=0)
        if total >= limits.max_documents_total:
            raise ValidationFailed(
                f"Batas kuota Paket {limits.name} tercapai (maksimal {limits.max_documents_total} dokumen). "
                f"Silakan upgrade untuk mengunggah lebih banyak dokumen."
            )

    # Check monthly upload limit
    if limits.max_uploads_per_month > 0:
        _, uploads_month = c.repo.get_usage_today(user.id)
        if uploads_month >= limits.max_uploads_per_month:
            raise ValidationFailed(
                f"Batas unggahan bulanan Paket {limits.name} tercapai ({limits.max_uploads_per_month} dokumen/bulan). "
                f"Silakan upgrade untuk kuota unggahan lebih besar."
            )


@router.post("", response_model=DocumentResponse, status_code=202)
def upload_document(
    background: BackgroundTasks,
    file: UploadFile = File(...),
    user: User = Depends(limit_by_user_and_ip("upload")),
    c: Container = Depends(get_container),
) -> Document:
    _check_upload_quota(user, c)
    max_bytes = _tier_max_bytes(user.tier)
    data = _read_limited(file, max_bytes)
    doc = c.documents.upload(user.id, file.filename, data)
    c.repo.increment_upload_usage(user.id)
    background.add_task(c.documents.ingest, user.id, doc.id)
    return doc


@router.post("/from-url", response_model=DocumentResponse, status_code=202)
async def upload_document_from_url(
    req: UploadUrlRequest,
    background: BackgroundTasks,
    user: User = Depends(limit_by_user_and_ip("upload")),
    c: Container = Depends(get_container),
) -> Document:
    _check_upload_quota(user, c)
    max_bytes = _tier_max_bytes(user.tier)
    url = req.url.strip()
    drive_match = re.search(r"drive\.google\.com/file/d/([a-zA-Z0-9_-]+)", url) or re.search(r"[?&]id=([a-zA-Z0-9_-]+)", url)
    if drive_match:
        file_id = drive_match.group(1)
        url = f"https://drive.google.com/uc?export=download&id={file_id}&confirm=t"

    filename = (req.filename or "").strip()
    if not filename:
        path_name = url.split("?")[0].split("/")[-1]
        filename = path_name if path_name else "dokumen.pdf"

    # 1. Check if URL is a YouTube Video Link
    yt_video_id = is_youtube_url(url)
    if yt_video_id:
        _validate_url(url)
        try:
            yt_filename, data = await fetch_youtube_content(url, yt_video_id)
            filename = (req.filename or "").strip() or yt_filename
        except Exception as e:
            raise ValidationFailed(f"Gagal mengambil transkrip video YouTube: {e}")
    else:
        try:
            data, content_type = await _safe_fetch_url(url)
            # 2. Check if content is HTML / Webpage article
            if "text/html" in content_type and not filename.lower().endswith((".pdf", ".docx", ".pptx")):
                web_filename, data = extract_webpage_article(url, data.decode("utf-8", errors="replace"))
                filename = (req.filename or "").strip() or web_filename
        except Exception as e:
            raise ValidationFailed(f"Gagal mengunduh berkas dari tautan: {e}")

    if len(data) > max_bytes:
        raise PayloadTooLarge(f"Ukuran file melebihi batas paket {user.tier.capitalize()} ({max_bytes // (1024 * 1024)} MB).")

    doc = c.documents.upload(user.id, filename, data)
    c.repo.increment_upload_usage(user.id)
    background.add_task(c.documents.ingest, user.id, doc.id)
    return doc


@router.get("", response_model=DocumentListResponse)
def list_documents(
    q: str | None = Query(default=None, max_length=200),
    status: Literal["uploading", "processing", "ready", "failed"] | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
) -> DocumentListResponse:
    items, total = c.documents.list(user.id, q, status, limit, offset)
    return DocumentListResponse(
        items=[DocumentResponse.model_validate(d) for d in items], total=total, limit=limit, offset=offset
    )


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: uuid.UUID, user: User = Depends(current_user), c: Container = Depends(get_container)
) -> Document:
    return c.documents.get(user.id, document_id)


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
def get_document_status(
    document_id: uuid.UUID, user: User = Depends(current_user), c: Container = Depends(get_container)
) -> Document:
    return c.documents.get(user.id, document_id)


@router.get("/{document_id}/file")
def download_document_file(
    document_id: uuid.UUID, user: User = Depends(current_user), c: Container = Depends(get_container)
) -> Response:
    doc, data = c.documents.read_file(user.id, document_id)
    import mimetypes

    content_type, _ = mimetypes.guess_type(doc.filename)
    if not content_type:
        content_type = "application/pdf" if doc.filename.lower().endswith(".pdf") else "text/plain"

    if doc.filename.lower().endswith(".svg"):
        content_type = "application/octet-stream"
        disposition = "attachment"
    else:
        disposition = "inline"

    safe_name = quote(doc.filename, safe="")
    return Response(
        content=data,
        media_type=content_type,
        headers={
            "Content-Disposition": f"{disposition}; filename*=UTF-8''{safe_name}",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        },
    )


@router.delete("/{document_id}", status_code=204)
def delete_document(
    document_id: uuid.UUID, user: User = Depends(current_user), c: Container = Depends(get_container)
) -> Response:
    c.documents.delete(user.id, document_id)
    return Response(status_code=204)
