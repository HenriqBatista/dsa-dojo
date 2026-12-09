from collections.abc import Iterator

from sqlmodel import Session

from app.db.engine import get_engine


def get_session() -> Iterator[Session]:
    """Dependency do FastAPI: uma sessão por requisição. Os testes trocam pela do banco de teste."""
    with Session(get_engine()) as session:
        yield session
