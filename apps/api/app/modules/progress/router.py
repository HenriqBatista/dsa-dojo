from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response
from sqlmodel import Session

from app.db.session import get_session
from app.modules.auth.dependencies import CurrentUser
from app.modules.progress import service
from app.modules.progress.schemas import ProgressImportIn, ProgressOut, ProgressSummaryOut
from app.schemas import MAX_STEP_INDEX, SLUG_PATTERN

router = APIRouter(prefix="/progress", tags=["progress"])

SessionDep = Annotated[Session, Depends(get_session)]
Slug = Annotated[str, Path(pattern=SLUG_PATTERN)]
StepIndex = Annotated[int, Path(ge=0, le=MAX_STEP_INDEX)]


@router.get("")
def list_progress(user: CurrentUser, session: SessionDep) -> list[ProgressSummaryOut]:
    assert user.id is not None
    return service.list_summaries(session, user.id)


# Antes de `/{slug}`: senão "import" seria lido como o slug de um problema.
@router.post("/import")
def import_progress(
    data: ProgressImportIn, user: CurrentUser, session: SessionDep
) -> list[ProgressSummaryOut]:
    """Mescla o progresso do localStorage com o do servidor (primeiro login)."""
    assert user.id is not None
    return service.import_local(session, user.id, data)


@router.get("/{slug}")
def get_progress(slug: Slug, user: CurrentUser, session: SessionDep) -> ProgressOut:
    assert user.id is not None
    return service.get_progress(session, user.id, slug)


@router.post("/{slug}")
def start_progress(
    slug: Slug, user: CurrentUser, session: SessionDep, response: Response
) -> ProgressOut:
    """Começa o problema: `201` se criou agora, `200` se já existia."""
    assert user.id is not None
    progress, created = service.start(session, user.id, slug)
    response.status_code = 201 if created else 200
    return progress


@router.post("/{slug}/steps/{index}")
def open_step(slug: Slug, index: StepIndex, user: CurrentUser, session: SessionDep) -> ProgressOut:
    assert user.id is not None
    return service.open_step(session, user.id, slug, index)


@router.post("/{slug}/solution")
def open_solution(slug: Slug, user: CurrentUser, session: SessionDep) -> ProgressOut:
    assert user.id is not None
    return service.open_solution(session, user.id, slug)
