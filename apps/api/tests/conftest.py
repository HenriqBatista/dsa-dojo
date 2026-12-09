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
from app.config import get_settings
from app.db.session import get_session
from app.main import app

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
def client(session: Session) -> Iterator[TestClient]:
    """Client HTTP cujas rotas usam a sessão do banco de teste."""
    app.dependency_overrides[get_session] = lambda: session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
