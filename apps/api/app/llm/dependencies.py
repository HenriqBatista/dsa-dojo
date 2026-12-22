"""Dependência do FastAPI que entrega o `LLMProvider` às rotas do tutor (#16)."""

from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from pydantic import SecretStr

from app.config import Settings, get_settings
from app.errors import DomainError
from app.llm.anthropic_provider import AnthropicProvider
from app.llm.gemini_provider import GeminiProvider
from app.llm.provider import LLMProvider

TUTOR_NOT_CONFIGURED = "TUTOR_NOT_CONFIGURED"
"""Código do erro quando falta a chave do provedor escolhido. O web mostra "tutor indisponível"."""


def get_llm_provider(settings: Annotated[Settings, Depends(get_settings)]) -> LLMProvider:
    """Devolve o provider escolhido por `LLM_PROVIDER` (ADR 0012), criado com a chave dele.

    - `anthropic` (o padrão): `AnthropicProvider`, com a `ANTHROPIC_API_KEY`.
    - `gemini`: `GeminiProvider`, com a `GEMINI_API_KEY` e os modelos `GEMINI_HINT_MODEL` e
      `GEMINI_REVIEW_MODEL`.

    As rotas recebem o provider por `Depends(get_llm_provider)`. Nos testes,
    `app.dependency_overrides[get_llm_provider] = lambda: FakeProvider([...])` troca pelo fake,
    do mesmo jeito que o `conftest.py` já troca o GitHub pelo `FakeGitHubOAuth`.

    Sem a chave do provedor escolhido, levanta `DomainError(TUTOR_NOT_CONFIGURED, ..., 503)`. Como
    a checagem roda na dependência, antes de a rota abrir o stream SSE, o cliente recebe um JSON de
    erro comum (`{"error": {code, message}}`), e não um stream quebrado no meio.
    """
    # A checagem fica aqui, e não nos adapters: o erro é de HTTP (status 503, formato do
    # `DomainError`), e os adapters só conhecem `LLMError`.
    if settings.llm_provider == "gemini":
        key = _require_key(settings.gemini_api_key, "GEMINI_API_KEY")
        return _gemini_provider(key, settings.gemini_hint_model, settings.gemini_review_model)
    return _anthropic_provider(_require_key(settings.anthropic_api_key, "ANTHROPIC_API_KEY"))


def _require_key(key: SecretStr | None, env_name: str) -> str:
    """Devolve o valor da chave ou levanta o 503 `TUTOR_NOT_CONFIGURED`.

    Uma variável vazia no `.env` (`GEMINI_API_KEY=`) chega como `SecretStr("")`, por isso o
    `.strip()` além do `None`.
    """
    if key is None or not key.get_secret_value().strip():
        raise DomainError(
            TUTOR_NOT_CONFIGURED,
            f"O tutor ainda não está disponível: falta configurar a {env_name}.",
            503,
        )
    return key.get_secret_value()


@lru_cache
def _anthropic_provider(api_key: str) -> AnthropicProvider:
    """Cria o provider uma vez só por chave: o client do SDK reaproveita as conexões HTTP.

    O `@lru_cache` saiu do `get_llm_provider` porque agora ele recebe o `Settings`, que não é
    *hashable*; a chave (uma `str`) é, e serve de chave do cache.
    """
    return AnthropicProvider(api_key)


@lru_cache
def _gemini_provider(api_key: str, hint_model: str, review_model: str) -> GeminiProvider:
    """Igual ao `_anthropic_provider`: um provider por combinação de chave e modelos."""
    return GeminiProvider(api_key, hint_model, review_model)
