from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.db.models import utcnow
from app.db.session import get_session
from app.modules.auth.dependencies import CurrentUser
from app.modules.review import service
from app.modules.review.schemas import ReviewQueueOut

router = APIRouter(prefix="/review", tags=["review"])

SessionDep = Annotated[Session, Depends(get_session)]


@router.get("/queue")
def get_queue(user: CurrentUser, session: SessionDep) -> ReviewQueueOut:
    """Os problemas com revisão vencida e as próximas revisões."""
    assert user.id is not None
    return service.get_queue(session, user.id, utcnow())
