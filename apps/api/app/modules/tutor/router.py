from collections.abc import Iterator
from typing import Annotated

from fastapi import APIRouter, Depends, Path
from fastapi.sse import EventSourceResponse, ServerSentEvent
from sqlmodel import Session

from app.db.session import get_session
from app.modules.auth.dependencies import CurrentUser
from app.modules.tutor import service
from app.modules.tutor.dependencies import TutorDep, enforce_tutor_limit
from app.modules.tutor.schemas import ChatIn, HistoryMessageOut, ReviewIn, ReviewOut
from app.schemas import SLUG_PATTERN

router = APIRouter(prefix="/tutor", tags=["tutor"])

SessionDep = Annotated[Session, Depends(get_session)]
Slug = Annotated[str, Path(pattern=SLUG_PATTERN)]

# Nas rotas que chamam o LLM, a ordem das dependências é a ordem das checagens: login, limite e,
# por último, a chave (o `TutorDep`, que vem nos parâmetros de cada rota). O histórico não chama
# o LLM: não passa pelo limite nem exige a chave.
LIMITED = [Depends(enforce_tutor_limit)]


@router.post("/chat", response_class=EventSourceResponse, dependencies=LIMITED)
def chat(
    data: ChatIn, user: CurrentUser, session: SessionDep, tutor: TutorDep
) -> Iterator[ServerSentEvent]:
    """Uma dica em streaming (SSE): eventos `delta`, e no fim `done` ou `error`."""
    assert user.id is not None
    yield from service.stream_chat(session, user.id, data, tutor)


@router.post("/review", dependencies=LIMITED)
def review(data: ReviewIn, user: CurrentUser, session: SessionDep, tutor: TutorDep) -> ReviewOut:
    """Revisão da solução (sem streaming): corretude, complexidade e estilo."""
    assert user.id is not None
    return service.review(session, user.id, data, tutor)


@router.get("/history/{slug}")
def history(slug: Slug, user: CurrentUser, session: SessionDep) -> list[HistoryMessageOut]:
    """A conversa do chat do problema (sem as revisões), da mais antiga para a mais nova."""
    assert user.id is not None
    return service.chat_history(session, user.id, slug)
