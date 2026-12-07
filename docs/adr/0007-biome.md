# 0007. Biome para lint e formatação

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

O `create-next-app` gerou o ESLint com `eslint-config-next`. O outro projeto do Henrique (Finanças)
usa Biome, e manter as mesmas ferramentas e o mesmo estilo nos dois reduz atrito.

## Decisão

Biome na raiz (`biome.json`, a mesma configuração do Finanças: aspas simples, ponto e vírgula, linha
de 120). `pnpm lint` = `biome check .` e `pnpm lint:fix` = `biome check --write .`. O Python
continua com ruff.

## Alternativas descartadas

- **ESLint + Prettier:** duas ferramentas, mais lentas, e com regras diferentes das do outro projeto.

## Consequências

Perdem-se as regras específicas do `eslint-config-next` (Core Web Vitals, regras de hooks). As de
hooks do Biome cobrem o principal.
