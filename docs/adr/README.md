# Registro de decisões (ADR)

Cada arquivo registra **uma** decisão de arquitetura: o que foi escolhido, o que ficou de fora e o
custo aceito. Assim ninguém precisa refazer a discussão.

## Como escrever

1. Copie [`_modelo.md`](_modelo.md) para `NNNN-assunto-em-kebab-case.md`, com o próximo número livre.
2. Preencha Contexto, Decisão, Alternativas descartadas e Consequências. Seja curto.
3. Acrescente a linha na tabela abaixo, no mesmo PR da mudança.

**Não reescreva uma decisão antiga.** Para mudar uma decisão, crie um ADR novo e troque o status do
antigo para `substituída por [NNNN](NNNN-....md)`. O texto do antigo fica como estava.

Status possíveis: `proposta`, `aceita`, `substituída por NNNN`, `abandonada`.

## Índice

| #                                                   | Decisão                                              | Status                                         | Data       |
| --------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------- | ---------- |
| [0001](0001-monorepo-pnpm-uv.md)                    | Monorepo com pnpm e uv                               | aceita                                         | 2026-12-07 |
| [0002](0002-execucao-no-navegador.md)               | O código do usuário roda no navegador                | aceita                                         | 2026-12-07 |
| [0003](0003-conteudo-curado.md)                     | Conteúdo curado em MDX/JSON, organizado por padrão   | aceita                                         | 2026-12-07 |
| [0004](0004-tutor-com-llm-provider.md)              | Tutor com Claude por trás de um `LLMProvider` mínimo | aceita (interface em 0010, provedores em 0012) | 2026-12-07 |
| [0005](0005-auth-github-na-api.md)                  | Login com GitHub feito pela API                      | aceita                                         | 2026-12-07 |
| [0006](0006-deploy-vercel-render-neon.md)           | Deploy na Vercel, no Render e no Neon                | aceita                                         | 2026-12-07 |
| [0007](0007-biome.md)                               | Biome para lint e formatação                         | aceita                                         | 2026-12-07 |
| [0008](0008-codigo-em-ingles-texto-em-portugues.md) | Código em inglês, texto em português                 | aceita                                         | 2026-12-07 |
| [0009](0009-tanstack-query-sem-shadcn.md)           | TanStack Query no cliente, sem shadcn/ui             | aceita                                         | 2026-12-09 |
| [0010](0010-llm-provider-devolve-uso.md)            | `LLMProvider` devolve uso de tokens e eventos        | aceita (provedores em 0012)                    | 2026-12-21 |
| [0011](0011-contexto-do-tutor-vem-do-web.md)        | O contexto do tutor vem do web; limite por tokens    | aceita                                         | 2026-12-21 |
| [0012](0012-gemini-como-segundo-provedor.md)        | Gemini como segundo provedor do tutor                | aceita                                         | 2026-12-22 |
| [0013](0013-helpers-de-lista-e-arvore.md)           | Helpers de lista ligada e árvore com o campo `io`    | aceita                                         | 2026-12-22 |
