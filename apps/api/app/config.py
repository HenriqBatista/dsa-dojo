from functools import lru_cache
from typing import Literal

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET_KEY = "dev-secret-troque-em-producao-0123456789"


class Settings(BaseSettings):
    """Configuração lida do ambiente (ou de apps/api/.env)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    env: str = "dev"
    database_url: str = "postgresql+psycopg://dsa_dojo:dsa_dojo@localhost:5433/dsa_dojo"
    # Banco separado dos testes: o conftest cria se não existir e limpa entre os testes.
    database_url_test: str = "postgresql+psycopg://dsa_dojo:dsa_dojo@localhost:5433/dsa_dojo_test"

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

    # Tutor de IA (ADR 0004). A chave só existe na API; os testes usam o FakeProvider.
    # `SecretStr` esconde o valor no `repr` (aparece `**********` em logs e tracebacks); o valor
    # de verdade só sai com `.get_secret_value()`, no `get_llm_provider`. Sem a chave, o tutor
    # responde 503 `TUTOR_NOT_CONFIGURED` e o resto da API funciona normalmente.
    anthropic_api_key: SecretStr | None = None
    # Qual adapter atende o tutor (ADR 0012). Só a chave do provedor escolhido é exigida.
    llm_provider: Literal["anthropic", "gemini"] = "anthropic"
    # Gemini (Google AI Studio). Os nomes dos modelos ficam aqui, e não no código, porque os do
    # plano grátis mudam com frequência: confira em aistudio.google.com.
    gemini_api_key: SecretStr | None = None
    gemini_hint_model: str = "gemini-3.5-flash-lite"
    gemini_review_model: str = "gemini-3.5-flash-lite"
    # Limite de uso do tutor por usuário, em tokens (entrada + saída, revisões incluídas), em
    # janelas móveis de 1 hora e de 24 horas. Passou de um deles, o tutor responde 429.
    tutor_hourly_token_limit: int = 60_000
    tutor_daily_token_limit: int = 300_000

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
