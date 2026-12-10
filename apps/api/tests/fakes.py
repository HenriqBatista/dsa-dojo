"""Dublês usados nos testes, no lugar de serviços externos."""

from authlib.integrations.starlette_client import OAuthError
from fastapi.responses import RedirectResponse
from starlette.requests import Request
from starlette.responses import Response

from app.modules.auth.github import GitHubUser


class FakeGitHubOAuth:
    """Faz o papel do GitHub: redireciona para uma URL fixa e devolve o usuário configurado."""

    def __init__(self, user: GitHubUser) -> None:
        self.user = user
        self.fail = False
        self.redirect_uri: str | None = None

    async def authorize_redirect(self, request: Request, redirect_uri: str) -> Response:
        self.redirect_uri = redirect_uri
        return RedirectResponse("https://github.com/login/oauth/authorize", status_code=302)

    async def fetch_user(self, request: Request) -> GitHubUser:
        if self.fail:
            raise OAuthError(error="access_denied")
        return self.user
