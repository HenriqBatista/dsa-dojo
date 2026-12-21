from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlmodel import Session

from app.db.session import get_session
from app.modules.auth.dependencies import CurrentUser
from app.modules.progress.schemas import ProgressOut
from app.modules.submissions import service
from app.modules.submissions.schemas import SubmissionIn, SubmissionOut
from app.schemas import SLUG_PATTERN

router = APIRouter(prefix="/submissions", tags=["submissions"])

SessionDep = Annotated[Session, Depends(get_session)]


@router.post("", status_code=201)
def create_submission(data: SubmissionIn, user: CurrentUser, session: SessionDep) -> ProgressOut:
    """Grava um Submeter e devolve o progresso do problema já atualizado."""
    assert user.id is not None
    return service.create(session, user.id, data)


@router.get("")
def list_submissions(
    user: CurrentUser,
    session: SessionDep,
    problem_slug: Annotated[str, Query(alias="problemSlug", pattern=SLUG_PATTERN)],
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> list[SubmissionOut]:
    assert user.id is not None
    return service.list_recent(session, user.id, problem_slug, limit)
