# DSA Dojo

Plataforma pessoal para estudar **estruturas de dados e algoritmos** aprendendo o *raciocínio*, não só a resposta:
trilhas por padrão de resolução, problemas com raciocínio guiado passo a passo, editor com execução de TS e Python
no navegador e um tutor de IA socrático.

## Estrutura

| Pasta | O que é |
|---|---|
| `apps/web` | Next.js (App Router) + Tailwind + Monaco |
| `apps/api` | FastAPI (uv): auth, progresso, tutor de IA |
| `packages/content` | Lições e problemas (MDX/JSON) + validação |
| `packages/runner` | Execução de código do usuário (Worker + Pyodide), comparadores |
| `docs/adr` | Decisões de arquitetura |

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

## Roadmap

- [x] F0 — Base do monorepo, CI, ADRs
- [ ] F1 — Vertical slice: Two Sum ponta a ponta (runner TS + Python, tela de problema)
- [ ] F2 — API + OAuth GitHub + Postgres + progresso e fila de revisão
- [ ] F3 — Tutor de IA (você implementa o módulo Python com testes prontos)
- [ ] F4 — 6 trilhas, ~25 problemas
- [ ] F5 — UI/UX (frontend-design) + deploy
