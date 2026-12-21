from collections.abc import Iterator
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.sse import EventSourceResponse, ServerSentEvent
from sqlmodel import Session

from app.db.session import get_session
from app.modules.auth.dependencies import CurrentUser
from app.modules.tutor import service
from app.modules.tutor.dependencies import TutorDep, enforce_tutor_limit
from app.modules.tutor.schemas import ChatIn, ReviewIn, ReviewOut

# A ordem das dependências é a ordem das checagens: login, limite e, por último, a chave (o
# `TutorDep`, que vem nos parâmetros de cada rota).
router = APIRouter(prefix="/tutor", tags=["tutor"], dependencies=[Depends(enforce_tutor_limit)])

SessionDep = Annotated[Session, Depends(get_session)]


@router.post("/chat", response_class=EventSourceResponse)
def chat(
    data: ChatIn, user: CurrentUser, session: SessionDep, tutor: TutorDep
) -> Iterator[ServerSentEvent]:
    """Uma dica em streaming (SSE): eventos `delta`, e no fim `done` ou `error`."""
    assert user.id is not None
    yield from service.stream_chat(session, user.id, data, tutor)


@router.post("/review")
def review(data: ReviewIn, user: CurrentUser, session: SessionDep, tutor: TutorDep) -> ReviewOut:
    """Revisão da solução (sem streaming): corretude, complexidade e estilo."""
    assert user.id is not None
    return service.review(session, user.id, data, tutor)
