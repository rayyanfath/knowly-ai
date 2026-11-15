from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import Container, current_user, get_container, limit_by_ip, limit_by_user, limit_by_user_and_ip
from app.domain import ChatSession, User
from app.services.repository import InsufficientCredits
from app.schemas.api import (
    CreateSessionRequest,
    MessageResponse,
    SendMessageRequest,
    SendMessageResponse,
    SessionResponse,
)

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(
    body: CreateSessionRequest, user: User = Depends(current_user), c: Container = Depends(get_container)
) -> ChatSession:
    return c.chat.create_session(user.id, body.document_id, body.title)


@router.get("/sessions", response_model=list[SessionResponse])
def list_sessions(
    document_id: uuid.UUID | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
) -> list[ChatSession]:
    return c.chat.list_sessions(user.id, document_id, limit, offset)


@router.get("/sessions/{session_id}/messages", response_model=list[MessageResponse])
def list_messages(
    session_id: uuid.UUID,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(current_user),
    c: Container = Depends(get_container),
):
    return c.chat.list_messages(user.id, session_id, limit, offset)


@router.post("/sessions/{session_id}/messages", response_model=SendMessageResponse)
def send_message(
    session_id: uuid.UUID,
    body: SendMessageRequest,
    user: User = Depends(limit_by_user_and_ip("chat")),
    c: Container = Depends(get_container),
) -> SendMessageResponse:
    try:
        c.repo.decrement_user_credits(user.id, amount=1)
    except InsufficientCredits as e:
        raise HTTPException(
            status_code=402,
            detail=str(e),
        )

    c.repo.increment_question_usage(user.id)

    user_msg, assistant_msg = c.chat.ask(
        user.id, session_id, body.content, agent_id=body.agent_id, lang=body.lang
    )
    return SendMessageResponse(
        user_message=MessageResponse.model_validate(user_msg),
        assistant_message=MessageResponse.model_validate(assistant_msg),
    )


@router.post("/sessions/{session_id}/share")
def share_session(
    session_id: uuid.UUID,
    user: User = Depends(limit_by_user_and_ip("chat")),
    c: Container = Depends(get_container),
) -> dict[str, str]:
    """151. P2 Bagikan percakapan via tautan privat/publik tanpa membocorkan dokumen asli."""
    import jwt
    from datetime import datetime, timezone, timedelta

    # Verify session belongs to user
    session = c.chat._require_session(user.id, session_id)
    payload = {
        "sub": str(session.id),
        "uid": str(user.id),
        "type": "shared_chat",
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(days=30),
    }
    token = jwt.encode(payload, c.settings.jwt_secret, algorithm="HS256")
    share_url = f"{c.settings.app_base_url.rstrip('/')}/share/{token}"
    return {"token": token, "share_url": share_url}


@router.get("/shared/{token}", dependencies=[Depends(limit_by_ip("chat"))])
def get_shared_session(
    token: str,
    c: Container = Depends(get_container),
) -> dict:
    """151. P2 Tampilkan riwayat percakapan yang dibagikan tanpa akses dokumen/identitas pengguna."""
    import jwt

    try:
        payload = jwt.decode(token, c.settings.jwt_secret, algorithms=["HS256"])
        if payload.get("type") != "shared_chat":
            raise HTTPException(status_code=400, detail="Token tautan tidak valid.")
        session_id = uuid.UUID(payload["sub"])
        user_id = uuid.UUID(payload["uid"])
    except (jwt.PyJWTError, ValueError, KeyError):
        raise HTTPException(status_code=404, detail="Tautan percakapan sudah kedaluwarsa atau tidak valid.")

    session = c.repo.get_session(user_id, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Sesi percakapan tidak ditemukan.")

    messages = c.repo.list_messages(user_id, session_id, limit=200, offset=0)
    return {
        "title": session.title,
        "created_at": session.created_at.isoformat() if session.created_at else None,
        "messages": [
            {
                "id": str(m.id),
                "role": m.role,
                "content": m.content,
                "citations": m.citations,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in messages
        ],
    }
