# Como rodar o projeto

Dá para rodar só o web, sem API nem banco: os problemas, o editor e os testes funcionam, e o progresso fica no
navegador. A API é necessária para o login, a revisão e o tutor.

## Requisitos

- Node 20.19 ou mais novo e [pnpm](https://pnpm.io/)
- Para a API: Python 3.12, [uv](https://docs.astral.sh/uv/) e Docker

## Só o web

```bash
pnpm install
pnpm dev
```

Abra [localhost:3000](http://localhost:3000). O Two Sum fica em `/problems/two-sum`.

## A API e o banco

Na raiz do projeto:

```bash
docker compose up -d                 # Postgres, na porta 5433
cp apps/api/.env.example apps/api/.env
cd apps/api
uv sync
uv run alembic upgrade head          # cria as tabelas
uv run fastapi dev app/main.py
```

A API sobe em `http://localhost:8000`, com a documentação em `/docs`. O web a acessa por `/api/*`. No Windows,
use `python -m uv` se o `uv` não estiver no PATH.

As variáveis do `apps/api/.env` estão explicadas no próprio [`.env.example`](../apps/api/.env.example). Para o
web usar uma API em outro endereço, defina `API_URL` em `apps/web/.env.local`.

### Login com GitHub

1. Crie um OAuth App no GitHub (Settings › Developer settings › OAuth Apps), com:
   - **Homepage URL:** `http://localhost:3000`
   - **Authorization callback URL:** `http://localhost:3000/api/auth/callback`
2. No `apps/api/.env`, preencha `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` e `ALLOWED_GITHUB_LOGINS` (o seu
   login do GitHub).

O callback passa pelo web, e não direto pela API, para o cookie ficar no mesmo domínio.

### Tutor de IA

Exige login. No `apps/api/.env`, escolha o provedor e preencha só a chave dele:

| `LLM_PROVIDER` | Chave               | Onde criar                                            |
| -------------- | ------------------- | ----------------------------------------------------- |
| `anthropic`    | `ANTHROPIC_API_KEY` | [Console da Anthropic](https://console.anthropic.com) |
| `gemini`       | `GEMINI_API_KEY`    | [Google AI Studio](https://aistudio.google.com)       |

No plano grátis do Gemini, a Google pode usar os prompts e as respostas, incluindo o seu código, para treinar
modelos. Sem chave, o resto do app funciona e o tutor aparece como indisponível.

## Verificações

Na raiz:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm validate-content                # roda as soluções de referência contra os testes (precisa do Python)
```

Em `apps/api`, com o Postgres no ar:

```bash
uv run ruff check .
uv run ruff format --check .
uv run pytest
```

Os testes não chamam nenhum provedor de IA e não precisam de chave.

## Estrutura

| Pasta              | O que é                                              |
| ------------------ | ---------------------------------------------------- |
| `apps/web`         | Next.js (App Router), Tailwind e Monaco              |
| `apps/api`         | FastAPI: login, progresso, revisão e tutor de IA     |
| `packages/content` | Problemas e trilhas (MDX e JSON), com a validação    |
| `packages/runner`  | Execução do código do usuário (Web Worker e Pyodide) |
| `docs`             | Este guia, o roadmap, os guias e as decisões (ADRs)  |
