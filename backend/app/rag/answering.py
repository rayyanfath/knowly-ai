"""Turns retrieved chunks + an LLM into a grounded answer with trusted citations."""

from __future__ import annotations

import logging
import re
from collections.abc import Sequence
from dataclasses import dataclass, field

from app.domain import Citation, RetrievedChunk
from app.rag.language import detect_language, no_answer_message
from app.rag.llm import LLMClient
from app.rag.prompt import INSUFFICIENT_MARKER, SYSTEM_PROMPT, build_user_prompt

logger = logging.getLogger(__name__)

_MARKER_GROUP = re.compile(r"\[(S\d+(?:\s*[,;]\s*S\d+)*)\]")
_SNIPPET_CHARS = 240


def _is_creator_query(question: str) -> bool:
    q = re.sub(r"[^\w\s]", "", question.lower()).strip()
    if q in {"siapa yang menciptakan", "siapa yang membuat", "siapa yang bikin", "siapa pencipta", "siapa pembuat"}:
        return True
    targets = ("kamu", "anda", "knowly", "model ini", "ai ini", "sistem ini", "bot ini", "you")
    verbs = (
        "menciptakan",
        "membuat",
        "bikin",
        "mendevelop",
        "created",
        "made",
        "developed",
        "pencipta",
        "pembuat",
        "creator",
        "developer",
    )
    if any(t in q for t in targets) and any(v in q for v in verbs):
        return True
    if q in {"siapa penciptamu", "siapa pembuatmu", "siapa developermu", "who is your creator"}:
        return True
    return False


@dataclass(frozen=True)
class Answer:
    content: str
    citations: list[Citation] = field(default_factory=list)
    insufficient_evidence: bool = False


def _snippet(text: str) -> str:
    flat = " ".join(text.split())
    return flat if len(flat) <= _SNIPPET_CHARS else flat[: _SNIPPET_CHARS - 1].rstrip() + "…"


def _insufficient(question: str) -> Answer:
    return Answer(content=no_answer_message(question), citations=[], insufficient_evidence=True)


def _resolve_citations(
    text: str, chunks: Sequence[RetrievedChunk]
) -> tuple[str, list[Citation]]:
    """Keep only markers that point at a real retrieved chunk; build citations from metadata."""
    used: list[int] = []

    def replace(match: re.Match[str]) -> str:
        valid: list[int] = []
        for token in re.split(r"[,;]", match.group(1)):
            number = int(token.strip()[1:])
            if 1 <= number <= len(chunks):
                valid.append(number)
                if number not in used:
                    used.append(number)
        return "".join(f"[S{n}]" for n in valid)

    cleaned = _MARKER_GROUP.sub(replace, text)
    cleaned = re.sub(r"[ \t]+([.,;:!?])", r"\1", cleaned).strip()

    citations = [
        Citation(
            source_id=f"S{n}",
            chunk_id=str(chunks[n - 1].chunk_id),
            document_id=str(chunks[n - 1].document_id),
            document_name=chunks[n - 1].document_name,
            page_number=chunks[n - 1].page_number,
            snippet=_snippet(chunks[n - 1].content),
        )
        for n in used
    ]
    return cleaned, citations


def answer_question(
    question: str,
    chunks: Sequence[RetrievedChunk],
    llm: LLMClient,
    history: Sequence[tuple[str, str]] = (),
    min_relevance: float | None = None,
    model: str | None = None,
    lang: str | None = None,
) -> Answer:
    """Raises LLMError if the provider fails; callers decide how to surface that."""
    candidates = [c for c in chunks if min_relevance is None or c.score >= min_relevance]

    user_prompt = build_user_prompt(question, candidates, history, lang=lang)
    try:
        if model is not None:
            raw = llm.complete(SYSTEM_PROMPT, user_prompt, model=model)
        else:
            raw = llm.complete(SYSTEM_PROMPT, user_prompt)
    except TypeError:
        raw = llm.complete(SYSTEM_PROMPT, user_prompt)

    raw = re.sub(r"(?is)<thinking>.*?</thinking>", "", raw).strip()
    raw = re.sub(r"(?is)<think>.*?</think>", "", raw).strip()

    if _is_creator_query(question):
        if "Rayyan Fathan Addani" not in raw:
            active_lang = (lang or detect_language(question)).lower().strip()
            if active_lang in ("en", "english"):
                raw = "I was created and developed by Rayyan Fathan Addani."
            else:
                raw = "Saya diciptakan dan dikembangkan oleh Rayyan Fathan Addani."
            return Answer(content=raw, citations=[], insufficient_evidence=False)
        content, _ = _resolve_citations(raw, candidates)
        return Answer(content=content, citations=[], insufficient_evidence=False)

    if INSUFFICIENT_MARKER in raw:
        active_lang = (lang or detect_language(question)).lower().strip()
        if active_lang in ("en", "english"):
            return Answer(
                content="The document does not contain enough information to answer this question accurately.",
                citations=[],
                insufficient_evidence=True,
            )
        return _insufficient(question)

    content, citations = _resolve_citations(raw, candidates)
    return Answer(content=content, citations=citations, insufficient_evidence=False)
