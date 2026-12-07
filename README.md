# DSA Dojo

> **About (EN):** a personal platform to practice data structures & algorithms by learning the _reasoning_ behind each solution: pattern-based tracks, step-by-step guided reasoning, an in-browser editor that runs TypeScript and Python (Web Worker + Pyodide), and a Socratic AI tutor built with Python, FastAPI and the Claude API. Content and UI are in Brazilian Portuguese.

Plataforma pessoal para estudar **estruturas de dados e algoritmos** aprendendo o _raciocínio_, não só a resposta:
trilhas por padrão de resolução, problemas com raciocínio guiado passo a passo, editor com execução de TS e Python
no navegador e um tutor de IA socrático.

## Estrutura

| Pasta              | O que é                                                        |
| ------------------ | -------------------------------------------------------------- |
| `apps/web`         | Next.js (App Router) + Tailwind + Monaco                       |
| `apps/api`         | FastAPI (uv): auth, progresso, tutor de IA                     |
| `packages/content` | Lições e problemas (MDX/JSON) + validação                      |
| `packages/runner`  | Execução de código do usuário (Worker + Pyodide), comparadores |
| `docs/adr`         | Decisões de arquitetura                                        |

## Rodando localmente

Requisitos: Node 20+, pnpm, Python 3.12, [uv](https://docs.astral.sh/uv/), Docker.

```bash
pnpm install
docker compose up -d          # Postgres
pnpm dev                      # web em http://localhost:3000
cd apps/api && uv sync && uv run fastapi dev app/main.py   # API em http://localhost:8000
```

## Qualidade

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm validate-content
cd apps/api && uv run ruff check . && uv run pytest
```

## Roadmap e decisões

- Roadmap: [`docs/tarefas-futuras.md`](docs/tarefas-futuras.md)
- Decisões de arquitetura: [`docs/adr/`](docs/adr/README.md)
- Instruções para agentes de IA: [`AGENTS.md`](AGENTS.md)
