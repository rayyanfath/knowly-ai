"""Page-aware chunking.

Chunks never span pages, so every chunk has exactly one trustworthy page number
(citations depend on it). "Tokens" are approximated as whitespace-delimited words;
size and overlap are configurable.
"""

from __future__ import annotations

import re
from collections.abc import Sequence

from app.domain import ChunkDraft
from app.rag.extraction import PageText

_TOKEN = re.compile(r"\S+")


def split_text(text: str, size: int, overlap: int) -> list[str]:
    if size <= 0:
        raise ValueError("size must be positive")
    if overlap < 0 or overlap >= size:
        raise ValueError("overlap must be >= 0 and smaller than size")

    spans = [m.span() for m in _TOKEN.finditer(text)]
    n = len(spans)
    if n == 0:
        return []

    step = size - overlap
    chunks: list[str] = []
    start = 0
    while start < n:
        end = min(start + size, n)
        # Slice the original text so line breaks and spacing inside a chunk are preserved.
        chunks.append(text[spans[start][0] : spans[end - 1][1]])
        if end == n:
            break
        start += step
    return chunks


def chunk_pages(pages: Sequence[PageText], size: int, overlap: int) -> list[ChunkDraft]:
    drafts: list[ChunkDraft] = []
    for page in pages:
        for piece in split_text(page.text, size, overlap):
            drafts.append(
                ChunkDraft(chunk_index=len(drafts), page_number=page.page_number, content=piece)
            )
    return drafts
