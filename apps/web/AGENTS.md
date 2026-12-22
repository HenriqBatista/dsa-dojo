<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Web (apps/web)

Next.js 16 (App Router) + React 19 + TypeScript + **Tailwind 4** + **Monaco Editor**.
As regras gerais (execução de código, conteúdo, idioma, nomes) estão no `AGENTS.md` da raiz e valem aqui.
O produto e o design system estão em `PRODUCT.md` e `DESIGN.md` nesta pasta, gerados pela skill
impeccable. Leia os dois antes de criar ou mudar qualquer tela.

## Organização

```
src/
  app/                  rotas do App Router: /, /tracks/[pattern], /problems/[slug], /review
  features/<area>/      tudo de uma área: componentes, hooks e chamadas à API
                        (problem, editor, runner, tutor, progress, tracks)
  components/           componentes próprios reutilizáveis
  lib/                  api.ts (fetch base), content.ts (leitura de @dsa-dojo/content), utils.ts
```

- **Os arquivos de rota ficam finos**: buscam os dados (Server Components) e renderizam um
  componente da feature.
- Conteúdo (problemas e lições) vem de `@dsa-dojo/content` e é lido no servidor, no build ou na
  requisição. O cliente não importa os `solution.*`: a solução só é carregada quando o usuário
  abre a aba Soluções.
- **Nenhum componente chama `fetch` direto.** Toda chamada à API passa por `lib/api.ts` e pelos hooks
  de `features/<area>/`. A API é acessada por `/api/*`, que o `next.config.ts` reescreve para o
  FastAPI (mesmo domínio, cookie httpOnly, sem CORS).

## Execução de código

- Sempre pelo `@dsa-dojo/runner`. Nada de `eval`/`new Function` fora do Worker do runner.
- O Pyodide é carregado de forma lazy (só quando a linguagem for Python) e reaproveitado entre execuções.
- O editor (Monaco) é carregado só no cliente (`dynamic(..., { ssr: false })`).

## Dados e componentes

Decidido no [ADR 0009](../../docs/adr/0009-tanstack-query-sem-shadcn.md).

- **TanStack Query** para os dados da API (entra na Fase 2): `lib/api.ts` faz o `fetch` e os hooks de
  `features/<area>/` usam `useQuery`/`useMutation`. Componente nenhum importa o TanStack Query direto.
  O conteúdo segue lido no servidor e o streaming do tutor (SSE) fica fora do Query.
- **Sem shadcn/ui** e sem outra biblioteca de componentes: os componentes são próprios e seguem o
  `DESIGN.md`. Precisa de um primitivo acessível complexo (diálogo, popover)? Pergunte antes.

## UI

- Siga o `DESIGN.md`: tokens do tema, tipografia, espaçamento e as regras nomeadas.
- **Só tokens de cor.** Nunca hex, `rgb()` ou cores soltas da paleta do Tailwind num componente.
  Precisa de uma cor nova? Crie o token nos modos claro e escuro.
- Textos da interface em português, com acentos. Termos técnicos em inglês (Two Pointers, Big O).
- **Nunca use emoji** na interface. Onde caberia um, use um ícone (biblioteca única, definida no `DESIGN.md`).
- Botão que chama a API ou executa código mostra que está esperando (spinner) até terminar.
- Atalhos de teclado (Ctrl+Enter roda, Ctrl+I abre o tutor) têm alternativa clicável e aparecem
  no `title`/tooltip.
- Acessibilidade: botão só com ícone tem `aria-label`; os resultados dos testes não dependem só da
  cor (sempre com ícone e texto "Passou"/"Falhou").
