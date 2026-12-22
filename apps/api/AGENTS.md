# API (apps/api)

Python 3.12 + **FastAPI**, gerenciado com **uv**. Banco Postgres com **SQLModel** + **Alembic** (a partir
da F2). Tutor de IA com os SDKs oficiais `anthropic` e `google-genai` por trás de um `LLMProvider` (F3).
As regras gerais (idioma, nomes, tutor, segredos) estão no `AGENTS.md` da raiz e valem aqui.

## Organização

```
app/
  main.py               cria o FastAPI, registra middlewares, handlers de erro e os routers
  config.py             Settings (pydantic-settings). Nunca use os.environ direto
  errors.py             DomainError e o handler que monta o formato de erro
  db/                   engine, sessão (dependency) e modelos SQLModel   (F2)
  migrations/           Alembic                                          (F2)
  modules/<area>/       router.py, service.py, repository.py, schemas.py
                        (auth, progress, submissions, review, tutor)
  llm/                  types.py, provider.py (Protocol), anthropic_provider.py,
                        gemini_provider.py, fake_provider.py, dependencies.py           (F3)
  tutor/                prompts.py, context.py, service.py                              (F3)
tests/                  pytest; conftest.py com client, banco de teste e FakeProvider
```

## Camadas (sempre nesta direção: router → service → repository)

- **router**: recebe a requisição, valida com os schemas Pydantic de `schemas.py`, pega o `user_id`
  da dependência de autenticação, chama o serviço e devolve o schema de resposta. Não coloque regra
  de negócio nem query aqui.
- **service**: regras de negócio (calcular a próxima revisão, decidir o status do progresso, montar
  o contexto do tutor).
- **repository**: só queries. Toda função recebe `user_id` e filtra por ele.
- Dependências entram por `Depends` (sessão do banco, usuário logado, `LLMProvider`), assim os
  testes podem trocar cada uma.

## Convenções HTTP

- Rotas em inglês, no plural: `GET /progress/{slug}`, `POST /submissions`, `GET /review/queue`.
  Ações que não são CRUD usam um verbo: `POST /tutor/chat`, `POST /tutor/review`.
- **JSON em camelCase**: os schemas herdam de uma base com `alias_generator=to_camel` e
  `populate_by_name=True`. No Python, os campos ficam em `snake_case`.
- Status: `200` leitura/edição, `201` criação, `204` exclusão, `400`/`422` validação, `401` não logado,
  `404` não encontrado (inclusive quando o recurso é de outro usuário), `409` conflito de regra,
  `429` limite do tutor.
- Formato de erro, sempre o mesmo (montado pelo handler de `errors.py`):
  ```json
  { "error": { "code": "PROBLEM_NOT_FOUND", "message": "Problema não encontrado.", "details": {} } }
  ```
  Lance erros de negócio com `DomainError(code, message, status)` em vez de `HTTPException` solta.
- Streaming do tutor por **SSE** (`text/event-stream`).

## Autenticação (F2)

- OAuth do GitHub com Authlib, feito pela própria API. Só os logins da allowlist (`ALLOWED_GITHUB_LOGINS`)
  entram. A sessão é um JWT num cookie `httpOnly`, `secure` e `SameSite=Lax`.
- O web acessa a API por `/api/*` (rewrite do Next), então tudo roda no mesmo domínio e sem CORS.
- Toda rota, menos `/health` e `/auth/*`, exige o usuário logado (`Depends(current_user)`).

## Tutor de IA e o módulo de aprendizado (F3)

- Interface mínima, sem tool use nem visão por enquanto (ADR 0010):
  `chat(messages, system, model, max_tokens) -> Completion` e `stream(...) -> Iterator[StreamEvent]`
  (`TextDelta`s e um `StreamEnd` com o `Usage`). O `system` é uma lista de `SystemBlock`, e
  `cache=True` marca o breakpoint do prompt caching. Os tipos ficam em `app/llm/types.py`.
- Os conceitos (tokens, streaming, prompt caching, ports & adapters) estão explicados em
  [`docs/guias/llm-e-tutor.md`](../../docs/guias/llm-e-tutor.md).
- Dois adapters, Anthropic e Gemini, escolhidos por `LLM_PROVIDER` (ADR 0012), mais um
  `FakeProvider` para os testes. Só a chave do provedor escolhido é exigida.
- `Model` é a **tarefa** (`HINT`, `REVIEW`), e não o nome do modelo: cada adapter traduz. Na
  Anthropic (`ANTHROPIC_MODELS`), Haiku 5.5 (`claude-haiku-5-5`) para dicas e Sonnet 5.5
  (`claude-sonnet-5-5`) para revisar soluções; no Gemini, `GEMINI_HINT_MODEL` e
  `GEMINI_REVIEW_MODEL`. Use prompt caching no bloco fixo (system + enunciado + raciocínio do
  problema); o Gemini ignora o `cache` e cacheia sozinho.
- **Gemini: consulte a documentação, nunca a memória.** Antes de mexer no `gemini_provider.py` ou
  nos `GEMINI_*_MODEL`, consulte o MCP `geminiDocs` (`claude mcp add --transport http geminiDocs
  https://gemini-api-docs-mcp.dev`, na raiz do repositório). Os nomes de modelos, os parâmetros
  e o plano grátis mudam com frequência: o `gemini-2.5-flash`, chutado de memória, já não aceitava
  contas novas, e o `thinking_budget` do Gemini 2.5 dá 400 no Gemini 3, que usa `thinking_level`.
  - Use só o SDK `google-genai`, nunca o antigo `google-generativeai`.
  - Use só modelos com plano grátis (confira a página de preços pelo MCP). O custo zero depende
    de o projeto Google da chave estar **sem billing ativo**.
  - Antes de trocar um modelo, faça uma chamada real com a chave para confirmar (o `pytest` nunca
    chama a rede).
- Rotas em `app/modules/tutor/` (ADR 0011): o web manda o conteúdo do problema no body. O chat
  só grava o par pergunta/resposta (`kind=chat`) e soma a dica no `StreamEnd`; a revisão grava
  com `kind=review` e não conta como dica. O limite soma os tokens de `tutor_messages` em 1 h e
  24 h (`TUTOR_HOURLY_TOKEN_LIMIT`, `TUTOR_DAILY_TOKEN_LIMIT`) e roda como dependência, antes do
  stream abrir.
  `GET /tutor/history/{slug}` devolve a conversa do chat para a gaveta do web: não chama o LLM, então
  não passa pelo limite nem exige a chave (o limite fica só nas rotas `POST`).
- **Regra de aprendizado:** `app/llm/` e `app/tutor/` são implementados pelo **Henrique**. O agente
  escreve o esqueleto (assinaturas, docstrings explicando o que cada parte faz e por quê) e os testes,
  e depois revisa o código dele. **Pergunte antes de escrever implementação nessas pastas.**

## Banco e migrations

- Modelos SQLModel em `app/db/models.py`, com `__tablename__` no plural e datas `TIMESTAMPTZ` em UTC.
  Enums são `StrEnum` gravados como VARCHAR pelo valor (`native_enum=False`), sem tipo ENUM no Postgres.
- O `SQLModel.metadata` tem uma `naming_convention`: não dê nomes manuais a índices e constraints.
- Toda mudança nos modelos vem com uma migration:
  `uv run alembic revision --autogenerate -m "descrição"`. **Revise a migration gerada** antes de
  commitar: o autogenerate não detecta tudo (renomear coluna, por exemplo, vira drop + add).
- `uv run alembic upgrade head` aplica; `uv run alembic check` confirma que modelos e migrations batem
  (o CI roda os dois).
- A URL vem sempre do `Settings`; o `alembic.ini` não tem URL.

## Testes

- pytest. Serviços com regra de negócio têm teste.
- Testes que tocam o banco usam um banco separado (`DATABASE_URL_TEST`) e limpam os dados entre os testes.
  Use as fixtures `session` e `client` do `tests/conftest.py`: elas criam o banco `*_test` se faltar,
  aplicam as migrations e fazem `TRUNCATE` depois de cada teste.
- O GitHub nunca é chamado: o `client` usa o `FakeGitHubOAuth` (`tests/fakes.py`) e settings de teste
  (fixture `settings`). Para uma rota que exige login, use a fixture `auth_client`, já logada como `user`.
- Nenhum teste chama a rede: o LLM é sempre o `FakeProvider`, e o OAuth do GitHub é mockado.

## Qualidade

- `uv run ruff check .` e `uv run ruff format .` (regras em `pyproject.toml`).
- Type hints em toda função pública. Prefira `pydantic`/`dataclass` a `dict` solto.
- Dependência nova com `uv add` (ou `uv add --dev`), só depois de perguntar.
