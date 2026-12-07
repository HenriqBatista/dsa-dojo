# 0003. Conteúdo curado em MDX/JSON, organizado por padrão

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

O objetivo é aprender o raciocínio por trás das soluções. Conteúdo gerado por IA na hora é
inconsistente e não tem testes confiáveis.

## Decisão

Trilhas por padrão de resolução (Two Pointers, Sliding Window...), com uma lição cada. Cada problema
tem os arquivos `meta.json`, `statement.mdx`, `reasoning.mdx` (passos desbloqueáveis), `tests.json`,
starters e soluções de referência em TS e Python, versionados em `packages/content`. Os enunciados
são escritos do zero. O guia de autoria está em `packages/content/AGENTS.md`.

## Alternativas descartadas

- **Gerado por IA em tempo real:** infinito, mas sem garantia de qualidade nem de testes corretos.
- **CMS ou banco com painel de administração:** infraestrutura demais para um autor só.
- **Organizar por estrutura de dados:** ensina "o que é", e não "como resolver". O padrão é o que
  destrava a resolução em entrevistas.

## Consequências

`pnpm validate-content` valida o schema e executa as soluções contra os testes. Escrever conteúdo dá
trabalho, e a IA só complementa (dicas do tutor).
