"""Dependência do FastAPI que entrega o `LLMProvider` às rotas do tutor (#16)."""

from app.llm.provider import LLMProvider


def get_llm_provider() -> LLMProvider:
    """Devolve o `AnthropicProvider`, criado com a `ANTHROPIC_API_KEY` do `Settings`.

    As rotas recebem o provider por `Depends(get_llm_provider)`. Nos testes,
    `app.dependency_overrides[get_llm_provider] = lambda: FakeProvider([...])` troca pelo fake,
    do mesmo jeito que o `conftest.py` já troca o GitHub pelo `FakeGitHubOAuth`.

    Dica: crie o provider uma vez só (com `functools.lru_cache`, como em `get_settings`), porque o
    client do SDK reaproveita as conexões HTTP.
    """
    raise NotImplementedError("Henrique implementa na #14")
