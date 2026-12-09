from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET_KEY = "dev-secret-troque-em-producao-0123456789"


class Settings(BaseSettings):
    """Configuração lida do ambiente (ou de apps/api/.env)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: str = "dev"
    database_url: str = "postgresql+psycopg://dsa_dojo:dsa_dojo@localhost:5432/dsa_dojo"
    # Banco separado dos testes: o conftest cria se não existir e limpa entre os testes.
    database_url_test: str = "postgresql+psycopg://dsa_dojo:dsa_dojo@localhost:5432/dsa_dojo_test"

    # Login com GitHub (ADR 0005).
    github_client_id: str = ""
    github_client_secret: str = ""
    # Logins do GitHub que podem entrar, separados por vírgula.
    allowed_github_logins: str = ""
    # Assina o JWT do cookie de sessão e o cookie do state do OAuth.
    secret_key: str = DEV_SECRET_KEY
    # Endereço do web: o callback do OAuth e os redirecionamentos passam por ele (rewrite /api/*).
    web_url: str = "http://localhost:3000"
    session_days: int = 7

    @property
    def is_prod(self) -> bool:
        return self.env == "prod"

    @property
    def allowed_logins(self) -> frozenset[str]:
        return frozenset(
            login.strip().lower()
            for login in self.allowed_github_logins.split(",")
            if login.strip()
        )

    @model_validator(mode="after")
    def _require_secret_in_prod(self) -> "Settings":
        if self.is_prod and (self.secret_key == DEV_SECRET_KEY or len(self.secret_key) < 32):
            raise ValueError("Em produção, SECRET_KEY precisa ser definida, com 32+ caracteres.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
