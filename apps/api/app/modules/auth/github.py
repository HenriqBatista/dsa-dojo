"""Conversa com o GitHub via OAuth. Fica atrás de um Protocol para os testes não usarem a rede."""

from dataclasses import dataclass
from functools import lru_cache
from typing import Protocol

from authlib.integrations.starlette_client import OAuth
from starlette.requests import Request
from starlette.responses import Response

from app.config import get_settings


@dataclass(frozen=True)
class GitHubUser:
    id: int
    login: str
    name: str | None
    avatar_url: str | None


class GitHubOAuth(Protocol):
    async def authorize_redirect(self, request: Request, redirect_uri: str) -> Response:
        """Resposta que leva o navegador para a tela de autorização do GitHub."""
        ...

    async def fetch_user(self, request: Request) -> GitHubUser:
        """Troca o `code` do callback por um token e busca o usuário. Falha com OAuthError."""
        ...


class AuthlibGitHubOAuth:
    def __init__(self, client_id: str, client_secret: str) -> None:
        oauth = OAuth()
        oauth.register(
            name="github",
            client_id=client_id,
            client_secret=client_secret,
            access_token_url="https://github.com/login/oauth/access_token",
            authorize_url="https://github.com/login/oauth/authorize",
            api_base_url="https://api.github.com/",
            client_kwargs={"scope": "read:user"},
        )
        self._client = oauth.create_client("github")

    async def authorize_redirect(self, request: Request, redirect_uri: str) -> Response:
        return await self._client.authorize_redirect(request, redirect_uri)

    async def fetch_user(self, request: Request) -> GitHubUser:
        token = await self._client.authorize_access_token(request)
        resp = await self._client.get("user", token=token)
        resp.raise_for_status()
        data = resp.json()
        return GitHubUser(
            id=int(data["id"]),
            login=str(data["login"]),
            name=data.get("name"),
            avatar_url=data.get("avatar_url"),
        )


@lru_cache
def get_github_oauth() -> GitHubOAuth:
    """Dependency do FastAPI. Os testes trocam por um fake."""
    settings = get_settings()
    return AuthlibGitHubOAuth(settings.github_client_id, settings.github_client_secret)
