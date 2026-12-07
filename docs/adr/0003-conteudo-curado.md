# ADR 0003 — Conteúdo curado em MDX/JSON

- **Status:** aceita (2026-12-07)

## Contexto
O objetivo é aprender o raciocínio; conteúdo gerado em tempo real é pouco confiável.

## Decisão
Trilhas por padrão de resolução. Cada problema tem meta.json, statement.mdx, reasoning.mdx (passos desbloqueáveis), tests.json, starters e soluções de referência em TS e Python. Enunciados escritos do zero, em PT-BR com termos técnicos em inglês.

## Consequências
`pnpm validate-content` garante o schema e que as soluções de referência passam nos próprios testes. A IA só complementa.
