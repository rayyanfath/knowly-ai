from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import Container, current_user, get_container, limit_by_user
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
    user: User = Depends(limit_by_user("chat")),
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
