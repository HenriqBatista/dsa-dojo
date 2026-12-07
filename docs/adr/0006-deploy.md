# ADR 0006 — Deploy Vercel + Render + Neon

- **Status:** aceita (2026-12-07)

## Contexto
Custo baixo e o que o Henrique já conhece.

## Decisão
Web na Vercel, API no Render (Dockerfile), Postgres no Neon, persistência via SQLModel + Alembic.

## Consequências
O free tier do Render tem cold start de alguns segundos.
