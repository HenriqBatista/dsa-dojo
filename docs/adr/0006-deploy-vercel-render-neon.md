# 0006. Deploy na Vercel, no Render e no Neon

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

O projeto precisa de hospedagem barata, de preferência em serviços que o Henrique já conhece.

## Decisão

Web na Vercel, API no Render (Dockerfile) e Postgres no Neon. CI no GitHub Actions.

## Alternativas descartadas

- **Railway ou Fly para tudo:** sem cold start, mas com custo mensal.
- **AWS (App Runner/ECS + RDS):** bom para estudar infraestrutura, mas caro e trabalhoso para um
  projeto pessoal.

## Consequências

O free tier do Render tem cold start de alguns segundos: a UI precisa mostrar que está esperando a API.
