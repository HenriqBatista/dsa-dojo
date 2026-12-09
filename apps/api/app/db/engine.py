from functools import lru_cache

from sqlalchemy import Engine
from sqlmodel import create_engine

from app.config import get_settings


@lru_cache
def get_engine() -> Engine:
    """Engine único da aplicação. Só conecta no primeiro uso, não no import."""
    return create_engine(get_settings().database_url, pool_pre_ping=True)
