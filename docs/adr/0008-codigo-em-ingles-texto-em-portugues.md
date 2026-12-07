# 0008. Código em inglês, texto em português

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

O Henrique estuda para entrevistas, que usam nomes em inglês (Two Sum, Sliding Window), e o repositório
é público, como portfólio. Por outro lado, o conteúdo didático e o uso diário são em português.

## Decisão

Identificadores, arquivos, rotas (`/problems/two-sum`), tabelas e JSON em inglês. Interface,
conteúdo, comentários, docs, ADRs e commits em português, com acentos. O README tem uma seção em inglês.

## Alternativas descartadas

- **Código de domínio em português (como no Finanças):** fica estranho ao lado dos nomes de
  algoritmos e é menos legível para recrutadores de fora.
- **Tudo em inglês:** o conteúdo didático rende mais em português para o Henrique.

## Consequências

A mesma ideia aparece com dois nomes (trilha/`track`, passo/`step`). O glossário do `AGENTS.md` da
raiz faz a ponte.
