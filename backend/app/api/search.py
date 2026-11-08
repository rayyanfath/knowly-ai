from fastapi import APIRouter, Depends

from app.api.deps import Container, current_user, get_container
from app.domain import User
from app.schemas.api import SearchRequest, SearchResultResponse

router = APIRouter(prefix="/search", tags=["search"])

_SNIPPET = 300


@router.post("", response_model=list[SearchResultResponse])
def semantic_search(
    body: SearchRequest, user: User = Depends(current_user), c: Container = Depends(get_container)
) -> list[SearchResultResponse]:
    results = c.search.semantic_search(user.id, body.query, body.document_id, body.limit)
    out = []
    for r in results:
        flat = " ".join(r.content.split())
        out.append(
            SearchResultResponse(
                chunk_id=r.chunk_id, document_id=r.document_id, document_name=r.document_name,
                page_number=r.page_number,
                snippet=flat if len(flat) <= _SNIPPET else flat[: _SNIPPET - 1].rstrip() + "…",
                score=round(r.score, 4),
            )
        )
    return out
