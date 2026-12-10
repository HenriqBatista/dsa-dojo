from typing import Annotated

from fastapi import Depends, Request
from sqlmodel import Session

from app.config import Settings, get_settings
from app.db.models import User
from app.db.session import get_session
from app.errors import DomainError
from app.modules.auth import repository
from app.modules.auth.service import SESSION_COOKIE
from app.modules.auth.tokens import decode_token


def current_user(
    request: Request,
    session: Annotated[Session, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> User:
    """Usuário logado, pelo JWT do cookie. Sem sessão válida, responde 401."""
    token = request.cookies.get(SESSION_COOKIE)
    user_id = decode_token(token, settings.secret_key) if token else None
    user = repository.get_user_by_id(session, user_id) if user_id is not None else None
    if user is None:
        raise DomainError("UNAUTHENTICATED", "Faça login para continuar.", 401)
    return user


CurrentUser = Annotated[User, Depends(current_user)]
