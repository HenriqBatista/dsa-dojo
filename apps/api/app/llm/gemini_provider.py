"""Adapter do Gemini (SDK oficial `google-genai`, Google AI Studio). Implementado pelo agente na
#50, a pedido do Henrique (ADR 0012).

Tem a mesma estrutura do `anthropic_provider.py`, para dar para comparar os dois lado a lado:

1. `to_gemini_params`: uma função **pura** que traduz os nossos tipos para os argumentos do SDK.
   Por ser pura, dá para testar sem rede (`tests/test_llm_gemini_params.py`).
2. `GeminiProvider`: chama o SDK com esses argumentos e traduz a resposta de volta
   (`Completion`, `TextDelta`, `StreamEnd`, `Usage`), e as exceções do SDK para `LLMError`.

O que muda em relação à Claude API:

- O `assistant` se chama `model`, e cada mensagem é uma lista de `parts` (aqui, só texto).
- O system vai em `config.system_instruction`, como uma string só.
- **Não existe breakpoint de cache**: o Gemini cacheia prefixos repetidos sozinho (*cache
  implícito*), então o `SystemBlock.cache` é ignorado. Manter os blocos na mesma ordem continua
  ajudando, porque o prefixo fica idêntico de uma chamada para outra.
- Os modelos Gemini 3 **raciocinam** (*thinking*) antes de responder, e esses tokens saem do mesmo
  `max_output_tokens` da resposta. Por isso a dica usa o raciocínio mínimo
  (`thinking_level="minimal"`).

Os comentários "O que era para fazer" / "O que foi feito" marcam os pontos que eram do Henrique.
"""

from collections.abc import Iterator, Sequence
from typing import TypedDict

import httpx
from google import genai
from google.genai import errors, types

from app.llm.provider import LLMError
from app.llm.types import (
    Completion,
    Message,
    Model,
    StreamEnd,
    StreamEvent,
    SystemBlock,
    TextDelta,
    Usage,
)

DEFAULT_STOP_REASON = "end_turn"
"""O mesmo vocabulário do adapter da Anthropic, para o resto da API não depender do provedor."""

HINT_THINKING_LEVEL: types.ThinkingLevel = types.ThinkingLevel.MINIMAL
"""Quanto a dica raciocina. A dica é curta e precisa ser rápida, e o raciocínio comeria o
`HINT_MAX_TOKENS`, então ela usa o nível mínimo.

Os modelos Gemini 3 controlam o raciocínio por **nível** (`thinking_level`: `minimal`, `low`,
`medium`, `high`...). O `thinking_budget` (um número de tokens) era o controle do Gemini 2.5: no
`gemini-3.5-flash-lite`, `thinking_budget=0` responde 400 `INVALID_ARGUMENT`."""

GEMINI_ERRORS: tuple[type[Exception], ...] = (
    errors.APIError,
    errors.UnknownApiResponseError,
    httpx.HTTPError,
)
"""O que o SDK pode levantar ao falar com a API.

- `APIError`: a API respondeu com erro. É a base de `ClientError` (4xx: chave inválida, modelo que
  não existe, o 429 do limite do plano grátis) e de `ServerError` (5xx).
- `UnknownApiResponseError`: a resposta veio num formato que o SDK não entende.
- `httpx.HTTPError`: a rede falhou (timeout, conexão recusada). O SDK usa o `httpx` por baixo e não
  embrulha esses erros, ao contrário do SDK da Anthropic.
"""


class GeminiParams(TypedDict):
    """Os argumentos de `client.models.generate_content(**params)` e do `..._stream(**params)`."""

    model: str
    contents: list[types.ContentDict]
    config: types.GenerateContentConfigDict


def to_gemini_params(
    messages: Sequence[Message],
    system: Sequence[SystemBlock],
    model_name: str,
    max_tokens: int,
    thinking_level: types.ThinkingLevel | None = None,
) -> GeminiParams:
    """Traduz uma chamada do `LLMProvider` para os argumentos do SDK do Gemini.

    Regras:
    - `model_name` já é o nome do modelo (`"gemini-3.5-flash-lite"`): o `GeminiProvider` traduz a
      tarefa (`Model`) antes de chamar esta função.
    - Cada `Message` vira `{"role": ..., "parts": [{"text": ...}]}`, na mesma ordem, com
      `assistant` → `"model"`.
    - Os textos dos `SystemBlock` são juntados com uma linha em branco, na mesma ordem, em
      `config["system_instruction"]`. O `cache` é ignorado (o cache do Gemini é implícito).
      Sem blocos, a chave fica de fora.
    - `max_tokens` vira `config["max_output_tokens"]`.
    - `thinking_level`, quando não é `None`, vira `config["thinking_config"]`. `None` deixa o
      padrão do modelo.
    """
    # O que era para fazer: traduzir os NOSSOS tipos para os dicionários que o SDK aceita.
    # O que foi feito: o SDK aceita tanto classes (`types.Content`) quanto dicionários com a mesma
    # forma (`types.ContentDict`, um TypedDict). Usar dicionários deixa o teste simples: é só
    # comparar com `==`, como no `to_anthropic_params`.
    #
    # O Gemini não chama a resposta do modelo de `assistant`, e sim de `model`; o `user` é igual.
    # Cada mensagem é uma lista de `parts` porque ela poderia ter imagem ou arquivo junto do texto.
    contents: list[types.ContentDict] = [
        {
            "role": "model" if message.role == "assistant" else "user",
            "parts": [{"text": message.content}],
        }
        for message in messages
    ]

    config: types.GenerateContentConfigDict = {"max_output_tokens": max_tokens}

    # Na Claude API o system é uma lista de blocos por causa do `cache_control`. Aqui não há
    # breakpoint, então os blocos viram uma string só. O `"\n\n"` separa as partes como
    # parágrafos, e a ordem fixa mantém o prefixo idêntico para o cache implícito.
    if system:
        config["system_instruction"] = "\n\n".join(block.text for block in system)

    # Sem `thinking_config`, o modelo raciocina o quanto quiser (o padrão dele).
    if thinking_level is not None:
        config["thinking_config"] = {"thinking_level": thinking_level}

    return {"model": model_name, "contents": contents, "config": config}


def _to_usage(usage: types.GenerateContentResponseUsageMetadata | None) -> Usage:
    """Traduz o `usage_metadata` do SDK para o nosso `Usage`.

    - `prompt_token_count` é a entrada INTEIRA, cache incluído; o nosso `input_tokens` é só a parte
      que não veio do cache, então o cache é descontado.
    - `cached_content_token_count` vira `cache_read_tokens`. O Gemini não informa gravação no
      cache, então `cache_write_tokens` fica 0.
    - `output_tokens` soma a resposta (`candidates_token_count`) e o raciocínio
      (`thoughts_token_count`): os dois são saída, e os dois contam no limite de uso.
    - Todos os campos podem vir `None` e então valem 0. Sem `usage_metadata`, tudo é 0.
    """
    # O que era para fazer: converter os nomes do SDK para os nossos e tratar os campos opcionais.
    # O que foi feito: como no adapter da Anthropic, `x or 0` troca `None` por 0. A diferença é a
    # conta: aqui o cache está DENTRO do `prompt_token_count`, e na Anthropic vem separado.
    if usage is None:
        return Usage(input_tokens=0, output_tokens=0)

    prompt = usage.prompt_token_count or 0
    cached = usage.cached_content_token_count or 0
    return Usage(
        input_tokens=prompt - cached,
        output_tokens=(usage.candidates_token_count or 0) + (usage.thoughts_token_count or 0),
        cache_read_tokens=cached,
    )


def _to_stop_reason(reason: types.FinishReason | None) -> str:
    """Traduz o `finish_reason` do Gemini para o vocabulário que a API já usa.

    `STOP` → `"end_turn"`, `MAX_TOKENS` → `"max_tokens"`, `None` → `"end_turn"` e qualquer outro
    motivo → o nome em minúsculas (`SAFETY` → `"safety"`).
    """
    # O que era para fazer: o web e o banco não podem depender de qual provedor respondeu.
    # O que foi feito: os dois motivos comuns ganham o nome que a Claude API usa; os raros
    # (bloqueio por segurança, recitação...) passam com o nome do próprio Gemini.
    if reason is None or reason == types.FinishReason.STOP:
        return DEFAULT_STOP_REASON
    if reason == types.FinishReason.MAX_TOKENS:
        return "max_tokens"
    return reason.name.lower()


class GeminiProvider:
    """`LLMProvider` de verdade, falando com a API do Gemini (Google AI Studio).

    Passo a passo:
    - `__init__`: cria e guarda um `genai.Client(api_key=api_key)`. A chave vem do `Settings`
      (`GEMINI_API_KEY`), e os nomes dos modelos também (`GEMINI_HINT_MODEL`,
      `GEMINI_REVIEW_MODEL`).
    - `_params`: traduz a tarefa (`Model`) para o modelo e o nível de raciocínio, e chama o
      `to_gemini_params`.
    - `chat`: `client.models.generate_content(**params)`. O texto está em `response.text` (vem
      `None` quando a resposta não tem texto), o motivo da parada em
      `response.candidates[0].finish_reason` e o uso em `response.usage_metadata`.
    - `stream`: `client.models.generate_content_stream(**params)` devolve um iterador de respostas
      parciais. Cada uma traz um pedaço do texto; o `usage_metadata` e o `finish_reason` chegam
      no último pedaço.
    - Erros: tudo o que está em `GEMINI_ERRORS` vira `LLMError`, com `from exc`.
    """

    def __init__(self, api_key: str, hint_model: str, review_model: str) -> None:
        # O que era para fazer: criar o client do SDK e guardar o nome do modelo de cada tarefa.
        # O que foi feito: o client é criado uma vez (o `dependencies.py` guarda o provider num
        # `lru_cache`) e reaproveita as conexões HTTP. O dicionário faz a tradução tarefa →
        # modelo que, na Anthropic, é o `ANTHROPIC_MODELS`.
        self._client = genai.Client(api_key=api_key)
        self._models: dict[Model, str] = {Model.HINT: hint_model, Model.REVIEW: review_model}

    def _params(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> GeminiParams:
        # Só a dica desliga o raciocínio. Na revisão, `None` deixa o modelo raciocinar quanto
        # achar necessário: é ali que o raciocínio mais ajuda, e ela roda poucas vezes.
        thinking_level = HINT_THINKING_LEVEL if model is Model.HINT else None
        return to_gemini_params(messages, system, self._models[model], max_tokens, thinking_level)

    def chat(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Completion:
        # O que era para fazer: chamar a API sem streaming e traduzir a resposta.
        # O que foi feito: `**params` espalha o dicionário como argumentos nomeados. O
        # `response.text` já junta só as partes de texto (e pula as de raciocínio); `or ""` cobre
        # o `None` de uma resposta vazia, por exemplo bloqueada por segurança.
        params = self._params(messages, system, model, max_tokens)
        try:
            response = self._client.models.generate_content(**params)
        except GEMINI_ERRORS as exc:
            raise LLMError(f"Falha ao chamar a API do Gemini: {exc}") from exc

        # `candidates` é uma lista (o Gemini pode gerar várias respostas); pedimos uma só.
        reason = response.candidates[0].finish_reason if response.candidates else None
        return Completion(
            text=response.text or "",
            usage=_to_usage(response.usage_metadata),
            stop_reason=_to_stop_reason(reason),
        )

    def stream(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Iterator[StreamEvent]:
        # O que era para fazer: a mesma chamada, mas entregando o texto aos poucos.
        # O que foi feito: um gerador, como no adapter da Anthropic. A diferença é que o SDK do
        # Gemini não tem um `get_final_message()`: cada pedaço é uma resposta parcial completa
        # (`GenerateContentResponse`), e o uso e o motivo da parada vêm preenchidos no último.
        # Por isso o laço guarda o último valor que apareceu e monta o `StreamEnd` no fim.
        #
        # O `try` envolve o laço INTEIRO: a conexão pode cair no meio da resposta, e o erro sai
        # durante o `for`, não na chamada.
        params = self._params(messages, system, model, max_tokens)
        usage: types.GenerateContentResponseUsageMetadata | None = None
        reason: types.FinishReason | None = None
        try:
            for chunk in self._client.models.generate_content_stream(**params):
                # Um pedaço pode vir sem texto (só com o uso, por exemplo): aí não há delta.
                if chunk.text:
                    yield TextDelta(chunk.text)
                if chunk.usage_metadata is not None:
                    usage = chunk.usage_metadata
                if chunk.candidates and chunk.candidates[0].finish_reason is not None:
                    reason = chunk.candidates[0].finish_reason
        except GEMINI_ERRORS as exc:
            raise LLMError(f"Falha no streaming da API do Gemini: {exc}") from exc

        yield StreamEnd(usage=_to_usage(usage), stop_reason=_to_stop_reason(reason))
