"""Regras do login: allowlist, criação do usuário e o cookie de sessão."""

from sqlmodel import Session
from starlette.responses import Response

from app.config import Settings
from app.db.models import User
from app.errors import DomainError
from app.modules.auth import repository
from app.modules.auth.github import GitHubUser
from app.modules.auth.tokens import create_token

SESSION_COOKIE = "session"


def login_with_github(session: Session, github_user: GitHubUser, settings: Settings) -> User:
    """Só quem está na allowlist entra. O login do GitHub é comparado sem maiúsculas."""
    if github_user.login.lower() not in settings.allowed_logins:
        raise DomainError("LOGIN_NOT_ALLOWED", "Este login do GitHub não tem acesso.", 403)
    return repository.upsert_github_user(session, github_user)


def set_session_cookie(response: Response, user_id: int, settings: Settings) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        create_token(user_id, settings.secret_key, settings.session_days),
        max_age=settings.session_days * 24 * 60 * 60,
        httponly=True,
        secure=settings.is_prod,
        samesite="lax",
        path="/",
    )


def clear_session_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        SESSION_COOKIE, httponly=True, secure=settings.is_prod, samesite="lax", path="/"
    )
