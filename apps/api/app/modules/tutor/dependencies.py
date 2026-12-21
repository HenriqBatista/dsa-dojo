"""Dependências das rotas do tutor.

Tudo o que pode recusar o pedido (sem login, sem chave, limite estourado) roda aqui, como
dependência, *antes* de a rota começar. No chat isso importa: depois que o stream SSE abre, o
status 200 já foi enviado e um erro só pode chegar como evento. Assim, 401, 503 e 429 saem como
o JSON de erro de sempre.
"""

from typing import Annotated

from fastapi import Depends
from sqlmodel import Session

from app.config import Settings, get_settings
from app.db.models import utcnow
from app.db.session import get_session
from app.llm.dependencies import get_llm_provider
from app.llm.provider import LLMProvider
from app.modules.auth.dependencies import CurrentUser
from app.modules.tutor import service
from app.tutor.service import TutorService


def get_tutor_service(
    provider: Annotated[LLMProvider, Depends(get_llm_provider)],
) -> TutorService:
    return TutorService(provider)


def enforce_tutor_limit(
    user: CurrentUser,
    session: Annotated[Session, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> None:
    """429 `TUTOR_LIMIT_REACHED` se o usuário já passou do teto de tokens."""
    assert user.id is not None
    service.check_limit(session, user.id, settings, utcnow())


TutorDep = Annotated[TutorService, Depends(get_tutor_service)]
