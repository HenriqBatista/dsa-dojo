from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuração lida do ambiente (ou de apps/api/.env)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: str = "dev"
    database_url: str = "postgresql+psycopg://dsa_dojo:dsa_dojo@localhost:5432/dsa_dojo"
    # Banco separado dos testes: o conftest cria se não existir e limpa entre os testes.
    database_url_test: str = "postgresql+psycopg://dsa_dojo:dsa_dojo@localhost:5432/dsa_dojo_test"


@lru_cache
def get_settings() -> Settings:
    return Settings()
