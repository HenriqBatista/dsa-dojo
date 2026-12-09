"""Fixtures compartilhadas: banco de teste isolado, sessão e client HTTP."""

from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import URL, Engine, make_url, text
from sqlmodel import Session, SQLModel, create_engine

import app.db.models  # noqa: F401  (registra as tabelas no SQLModel.metadata)
from app.config import Settings, get_settings
from app.db.models import User
from app.db.session import get_session
from app.main import app
from app.modules.auth.github import GitHubUser, get_github_oauth
from app.modules.auth.service import SESSION_COOKIE
from app.modules.auth.tokens import create_token
from tests.fakes import FakeGitHubOAuth

API_DIR = Path(__file__).resolve().parent.parent


def _create_database_if_missing(url: URL) -> None:
    """Cria o banco de teste conectando no banco `postgres`, que sempre existe."""
    admin = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    try:
        with admin.connect() as conn:
            exists = conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database}
            ).scalar()
            if not exists:
                conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    finally:
        admin.dispose()


@pytest.fixture(scope="session")
def test_engine() -> Iterator[Engine]:
    """Engine do banco de teste, já com as migrations aplicadas (o que também testa a migration)."""
    url = make_url(get_settings().database_url_test)
    if not (url.database or "").endswith("_test"):
        pytest.fail(
            f"DATABASE_URL_TEST precisa apontar para um banco *_test, não {url.database!r}."
        )

    _create_database_if_missing(url)

    cfg = Config(str(API_DIR / "alembic.ini"))
    cfg.attributes["database_url"] = url.render_as_string(hide_password=False)
    cfg.attributes["configure_logger"] = False
    command.upgrade(cfg, "head")

    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def session(test_engine: Engine) -> Iterator[Session]:
    """Sessão do banco de teste. Depois de cada teste, apaga os dados de todas as tabelas."""
    with Session(test_engine) as db:
        yield db
        db.rollback()

    tables = ", ".join(f'"{t.name}"' for t in SQLModel.metadata.sorted_tables)
    with test_engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))


@pytest.fixture
def settings() -> Settings:
    """Settings dos testes: allowlist conhecida e chave fixa."""
    return Settings(
        allowed_github_logins="henrique, Outra-Pessoa",
        secret_key="chave-de-teste-com-pelo-menos-32-bytes",
        web_url="http://web.test",
    )


@pytest.fixture
def github() -> FakeGitHubOAuth:
    """GitHub falso: nenhum teste fala com o GitHub de verdade."""
    return FakeGitHubOAuth(GitHubUser(id=101, login="henrique", name="Henrique", avatar_url=None))


@pytest.fixture
def client(session: Session, settings: Settings, github: FakeGitHubOAuth) -> Iterator[TestClient]:
    """Client HTTP cujas rotas usam o banco de teste, os settings de teste e o GitHub falso."""
    app.dependency_overrides[get_session] = lambda: session
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_github_oauth] = lambda: github
    with TestClient(app, follow_redirects=False) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def user(session: Session) -> User:
    """Usuário já cadastrado no banco."""
    user = User(github_id=101, github_login="henrique", name="Henrique")
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


@pytest.fixture
def auth_client(client: TestClient, user: User, settings: Settings) -> TestClient:
    """Client já logado como `user` (cookie de sessão válido)."""
    assert user.id is not None
    client.cookies.set(SESSION_COOKIE, create_token(user.id, settings.secret_key, days=1))
    return client
