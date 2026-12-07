# ADR 0001 — Monorepo pnpm + uv

- **Status:** aceita (2026-12-07)

## Contexto
Front em TS, API em Python e conteúdo compartilhado entre os dois.

## Decisão
Monorepo: `apps/web` (Next.js), `apps/api` (FastAPI via uv), `packages/content` (problemas e lições), `packages/runner` (execução de código). pnpm gerencia o JS; uv gerencia o Python dentro de `apps/api`.

## Consequências
Um PR muda front, API e conteúdo juntos. A CI é separada por linguagem (ci-web, ci-api).
