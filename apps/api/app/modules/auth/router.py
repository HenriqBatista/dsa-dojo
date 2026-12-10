from typing import Annotated

from authlib.integrations.starlette_client import OAuthError
from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import RedirectResponse
from sqlmodel import Session

from app.config import Settings, get_settings
from app.db.session import get_session
from app.errors import DomainError
from app.modules.auth import service
from app.modules.auth.dependencies import CurrentUser
from app.modules.auth.github import GitHubOAuth, get_github_oauth
from app.modules.auth.schemas import UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

SettingsDep = Annotated[Settings, Depends(get_settings)]
GitHubDep = Annotated[GitHubOAuth, Depends(get_github_oauth)]


@router.get("/login")
async def login(request: Request, github: GitHubDep, settings: SettingsDep) -> Response:
    """Leva para o GitHub. O callback volta pelo web (/api/*), no mesmo domínio do cookie."""
    return await github.authorize_redirect(request, f"{settings.web_url}/api/auth/callback")


@router.get("/callback")
async def callback(
    request: Request,
    github: GitHubDep,
    session: Annotated[Session, Depends(get_session)],
    settings: SettingsDep,
) -> RedirectResponse:
    try:
        github_user = await github.fetch_user(request)
    except OAuthError:
        return RedirectResponse(f"{settings.web_url}/login?error=oauth", status_code=302)

    try:
        user = service.login_with_github(session, github_user, settings)
    except DomainError:
        return RedirectResponse(f"{settings.web_url}/login?error=not-allowed", status_code=302)

    response = RedirectResponse(f"{settings.web_url}/", status_code=302)
    assert user.id is not None
    service.set_session_cookie(response, user.id, settings)
    return response


@router.post("/logout", status_code=204)
def logout(settings: SettingsDep) -> Response:
    response = Response(status_code=204)
    service.clear_session_cookie(response, settings)
    return response


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)
