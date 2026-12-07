# 0001. Monorepo com pnpm e uv

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

O projeto tem front em TypeScript, API em Python e conteúdo (problemas e lições) usado pelos dois:
o web renderiza o conteúdo e a API monta o contexto do tutor com ele.

## Decisão

Um repositório só: `apps/web` (Next.js), `apps/api` (FastAPI), `packages/content` e
`packages/runner`. O pnpm workspaces cuida do JS/TS, e o uv cuida do Python, só dentro de `apps/api`.
A CI é separada por linguagem (`ci-web.yml`, `ci-api.yml`).

## Alternativas descartadas

- **Dois repositórios (front e API):** o conteúdo ficaria duplicado ou teria que ser servido pela
  API, e uma mudança de ponta a ponta viraria dois PRs.
- **Turborepo/Nx:** com quatro pacotes, os scripts do pnpm bastam.

## Consequências

O pnpm não enxerga o Python: os comandos da API rodam dentro de `apps/api` com `uv run`. A API lê o
conteúdo direto do disco (`packages/content`), então o deploy da API precisa incluir essa pasta.
