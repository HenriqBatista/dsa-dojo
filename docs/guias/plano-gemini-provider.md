# Plano: adapter do Gemini (Google AI Studio) para o tutor

## Contexto

A `ANTHROPIC_API_KEY` está adiada, então o tutor só funciona com o `FakeProvider`. O Henrique vai
criar uma chave grátis no Google AI Studio e quer o tutor funcionando de verdade com o **Gemini**,
**sem perder** o adapter da Anthropic, que continua sendo o destino final.

A arquitetura já ajuda: o tutor só conhece o `LLMProvider` (`app/llm/provider.py`). A mudança é
quase toda dentro de `app/llm/`:

- um adapter novo;
- a escolha do provedor por configuração;
- tirar os nomes `claude-*` do `Model`.

O web, o banco e o `app/tutor/` não mudam.

**Fazer numa branch própria** (`feat/gemini-provider`) a partir da `main`, **depois** do merge da
`feat/tutor-context`, que hoje tem alterações sem commit em `app/tutor/`.

> **Regra de aprendizado (apps/api/AGENTS.md):** `app/llm/` é implementado pelo Henrique. O agente
> escreve o esqueleto (assinaturas e docstrings com o passo a passo, como no
> `anthropic_provider.py`) e os testes, e **pergunta antes de escrever a implementação**.
> **Pergunte também antes do `uv add google-genai`** (dependência nova).

## Decisões de design

1. **`Model` vira a tarefa, e não o nome do modelo.** Em `app/llm/types.py`, `Model.HINT = "hint"`
   e `Model.REVIEW = "review"`. Cada adapter traduz:
   - Anthropic: `ANTHROPIC_MODELS = {Model.HINT: "claude-haiku-5-5", Model.REVIEW: "claude-sonnet-5-5"}`
     em `anthropic_provider.py`, usado em `to_anthropic_params`.
   - Gemini: os nomes vêm do `Settings` (`gemini_hint_model`, `gemini_review_model`). Os nomes
     dos modelos grátis mudam com frequência, então ficam no `.env` e não no código.
   - `Model.HINT` e `Model.REVIEW` são usados só por identidade em `app/tutor/service.py` e nos
     testes, então nada quebra fora de `app/llm/`.
2. **Escolha explícita do provedor:** `llm_provider: Literal["anthropic", "gemini"] = "anthropic"`
   no `Settings`. O `get_llm_provider` decide pela configuração e valida a chave do provedor
   escolhido (sem a chave, continua o `503 TUTOR_NOT_CONFIGURED`).
3. **Prompt caching:** o Gemini faz cache implícito sozinho (prefixos repetidos), e o adapter ignora
   `SystemBlock.cache`. Os blocos do system são juntados com `"\n\n"` no `system_instruction`, na
   mesma ordem, o que mantém o prefixo estável e ajuda o cache implícito.
4. **`Usage`** (os tokens alimentam o limite de uso):
   - `input_tokens = prompt_token_count - cached_content_token_count`;
   - `cache_read_tokens = cached_content_token_count`;
   - `cache_write_tokens = 0`;
   - `output_tokens = candidates_token_count + thoughts_token_count` (raciocínio também é saída
     e conta no limite).
   - Campos `None` valem 0.
5. **Thinking:** os modelos Flash pensam por padrão, e os tokens de raciocínio saem do mesmo
   `max_output_tokens`. Isso pode cortar dicas curtas (`HINT_MAX_TOKENS`). Para a dica,
   `thinking_config=ThinkingConfig(thinking_budget=0)`; para a revisão, o padrão do modelo.
   **Confirmar na documentação do SDK** se o modelo escolhido aceita budget 0. Se não aceitar, usar
   o menor permitido.
6. **`stop_reason` normalizado** para o vocabulário que o resto da API já usa: `STOP` → `end_turn`,
   `MAX_TOKENS` → `max_tokens` e qualquer outro motivo → o nome em minúsculas (`safety`...).
7. **Erros:** `google.genai.errors.APIError` (base de `ClientError` 4xx, incluindo o 429 do limite
   grátis, e de `ServerError` 5xx) vira `LLMError(...) from exc`, no `chat` e no `stream`, com o
   `try` envolvendo o laço inteiro do stream, como no adapter da Anthropic.
8. **Privacidade:** no plano grátis, a Google pode usar prompts e respostas (código do usuário
   incluído) para treinar modelos. Fica registrado no ADR e no `.env.example`. Para um projeto
   pessoal, é um custo aceito.

## Arquivos

### Código (`apps/api`)

- `pyproject.toml` / `uv.lock`: `uv add google-genai` (**perguntar antes**).
- `app/config.py`:
  - `llm_provider: Literal["anthropic", "gemini"] = "anthropic"`;
  - `gemini_api_key: SecretStr | None = None`;
  - `gemini_hint_model: str = "gemini-2.5-flash"`;
  - `gemini_review_model: str = "gemini-2.5-pro"`.

  Confirmar os nomes no AI Studio, em "Rate limits"/"Models" do projeto, antes de fixar os defaults.
- `.env.example`: `LLM_PROVIDER`, `GEMINI_API_KEY` (com o link do aistudio.google.com e o aviso de
  treino no plano grátis), `GEMINI_HINT_MODEL` e `GEMINI_REVIEW_MODEL`, cada um com comentário.
- `app/llm/types.py`:
  - `Model` com os valores `"hint"` e `"review"`;
  - ajustar as docstrings de `Role`, `SystemBlock` e `Usage` para não falarem só da Claude API.
- `app/llm/anthropic_provider.py`: `ANTHROPIC_MODELS` e `to_anthropic_params` usando
  `ANTHROPIC_MODELS[model]`. É uma mudança mínima, e o resto fica igual.
- **novo** `app/llm/gemini_provider.py`, na mesma estrutura do `anthropic_provider.py`:
  - `to_gemini_params(messages, system, model_name, max_tokens, thinking_budget)`: função
    **pura** que devolve um `TypedDict`/dataclass com `model`, `contents` (role
    `assistant` → `"model"`, `user` → `"user"`, cada um com `parts=[{"text": ...}]`) e `config`
    (`system_instruction`, `max_output_tokens`, `thinking_config`).
  - `_to_usage(usage_metadata) -> Usage` e `_to_stop_reason(finish_reason) -> str`.
  - `GeminiProvider(api_key, hint_model, review_model)`, com o `genai.Client(api_key=...)`
    guardado em `self._client`:
    - `chat` usa `client.models.generate_content(...)`, junta o texto com `response.text`
      (pode vir `None`, e aí vale `""`) e pega o uso em `response.usage_metadata`;
    - `stream` usa `client.models.generate_content_stream(...)`, produz um `TextDelta` por chunk
      com texto, guarda o último `usage_metadata` e `finish_reason` e termina com um único
      `StreamEnd`.
  - A docstring de cada função traz o passo a passo sugerido e os comentários "O que era para
    fazer", deixando o corpo para o Henrique (regra de aprendizado).
- `app/llm/dependencies.py`: `get_llm_provider` escolhe por `settings.llm_provider`. Ganha um
  `_gemini_provider(api_key, hint_model, review_model)` com `@lru_cache`, igual ao
  `_anthropic_provider`. A mensagem do 503 cita o provedor configurado.
- `app/llm/provider.py`: a docstring do `LLMError` diz "rate limit do provedor", e não "da
  Anthropic".
- Comentário em `app/modules/tutor/service.py:81` ("A Claude API exige que a conversa comece com
  `user`"): o Gemini exige o mesmo. Trocar por "As APIs exigem...".

### Testes (`apps/api/tests`, sem rede)

- **novo** `test_llm_gemini_params.py`:
  - roles traduzidos (`assistant` → `model`), na ordem;
  - system juntado na ordem e `cache` ignorado;
  - `Model.HINT`/`REVIEW` mapeados para os nomes recebidos;
  - `max_output_tokens`;
  - `thinking_budget=0` só na dica;
  - `_to_usage` (desconta o cache da entrada, soma o thinking na saída, `None` vale 0);
  - `_to_stop_reason` (`STOP`, `MAX_TOKENS`, outro).
- **novo** `test_llm_gemini_errors.py`, no padrão do `test_llm_errors.py`: o client trocado por
  `SimpleNamespace(models=SimpleNamespace(generate_content_stream=...))`. Cobre:
  - deltas antes da falha e depois `LLMError` com `__cause__`;
  - stream completo termina com um `StreamEnd`;
  - `chat` com `APIError` vira `LLMError`.
- `test_llm_errors.py`:
  - os testes da chave passam a usar `llm_provider` explícito;
  - novos casos: `gemini` sem `GEMINI_API_KEY` dá 503, com a chave dá `GeminiProvider`, e o padrão
    continua `AnthropicProvider`.
- `test_llm_anthropic_params.py`: continua conferindo `"claude-haiku-5-5"`, agora vindo do mapa.
  Acrescentar um caso para `Model.REVIEW` → `"claude-sonnet-5-5"`.
- `test_tutor_*`: não mudam.

### Docs

- **novo** `docs/adr/0012-gemini-como-segundo-provedor.md` (copiar o `_modelo.md`):
  - **Contexto:** sem a chave da Anthropic por enquanto; o AI Studio tem plano grátis.
  - **Decisão:** um segundo adapter, escolhido por `LLM_PROVIDER`, e o `Model` vira a tarefa.
  - **Alternativas:** Groq/OpenRouter via SDK `openai`; Ollama.
  - **Consequências:** os dados podem ser usados para treino; o caching é implícito; limites
    grátis baixos (429 vira `LLMError`); a Anthropic continua como alvo.
- `docs/adr/0004-...md` e `0010-...md`: só a linha de status, "parte 'um adapter só' substituída
  por [0012]", sem reescrever o texto. Atualizar o índice em `docs/adr/README.md`.
- `apps/api/AGENTS.md`, seção do tutor:
  - "Só existe o adapter da Anthropic" vira "Anthropic e Gemini, escolhidos por `LLM_PROVIDER`";
  - os modelos por provedor;
  - `Model` é a tarefa.
- `docs/guias/llm-e-tutor.md`: o diagrama ganha o `gemini_provider.py`, mais uma nota curta sobre o
  cache implícito do Gemini × o `cache_control` explícito da Anthropic, e sobre thinking tokens.
- `docs/tarefas-futuras.md`: um item "Adapter do Gemini", marcado ✅ ao concluir.
- Pedir para atualizar a memória `anthropic-key-adiada`: o tutor real passa a rodar com o Gemini.

## Ordem de execução

1. Branch `feat/gemini-provider` a partir da `main` atualizada. Se houver um GitHub issue, abrir
   ou citar (`Closes #N`).
2. Perguntar e então `uv add google-genai`.
3. `types.py` (`Model` como tarefa), o mapa em `anthropic_provider.py` e o ajuste nos testes da
   Anthropic.
4. `config.py` e `.env.example`.
5. Esqueleto do `gemini_provider.py` com docstrings, mais os testes novos (vão falhar), mais o
   `dependencies.py`.
6. **Parar e perguntar ao Henrique** se ele implementa o adapter ou se o agente implementa.
7. ADR 0012, status dos ADRs antigos, `AGENTS.md`, guia e `tarefas-futuras.md`.
8. Perguntar se é para rodar a verificação abaixo.

## Verificação

- `cd apps/api; uv run pytest`: tudo passa, sem rede (o `FakeProvider` e os clients falsos).
- `uv run ruff check .` e `uv run ruff format --check .`.
- Manual, com a chave real: `.env` com `LLM_PROVIDER=gemini` e `GEMINI_API_KEY=...`, depois
  `uv run fastapi dev app/main.py` e `pnpm dev`. Abrir um problema e pedir uma dica: o texto chega
  aos poucos (SSE), o `done` traz `stopReason`, e a linha nova em `tutor_messages` tem
  `input_tokens`/`output_tokens` preenchidos. Pedir uma revisão da solução (modelo de revisão).
- Sem a `GEMINI_API_KEY`: o tutor responde 503 `TUTOR_NOT_CONFIGURED`.
