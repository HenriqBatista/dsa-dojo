# Tarefas futuras

Lista de funcionalidades do DSA Dojo, na ordem das fases. Cada fase vira um PR (ou poucos). Última
revisão em 22/12/2026.

**Legenda**

- ✅ **Pronto**: funciona de ponta a ponta.
- 🟡 **Base pronta**: já existe a estrutura (schema, tipos, testes), mas falta a parte visível.
- ⬜ **A fazer**: ainda não tem nada implementado.

---

## Fase 0: Base

- ✅ **Monorepo** pnpm + uv, com `apps/web`, `apps/api`, `packages/runner` e `packages/content`.
- ✅ **Qualidade**: Biome, Vitest, ruff e pytest. CI no GitHub Actions (`ci-web`, `ci-api`).
- ✅ **Instruções para agentes** (`AGENTS.md` + `CLAUDE.md`), ADRs e este roadmap.
- ✅ **Schema do conteúdo** (Zod) e comparadores do runner, com testes.

## Antes da F1: design

- ✅ **PRODUCT.md e DESIGN.md** em `apps/web`, gerados com a skill impeccable, com o contrato de design
  em `apps/web/.impeccable/`.

## Fase 1: Vertical slice (Two Sum de ponta a ponta)

- ✅ **Conteúdo do Two Sum**: enunciado, raciocínio guiado, testes, starters e soluções em TS e Python.
- ✅ **`validate-content` executa as soluções** de referência (TS e Python) contra todos os casos.
- ✅ **Runner de TS/JS** em Web Worker (sucrase), com console capturado, erro com linha, diff e timeout.
- ✅ **Runner de Python** com Pyodide servido pelo próprio app, num Worker aquecido e com o mesmo contrato do runner de TS.
- ✅ **Tela de problema** (`/problems/[slug]`): cartão de procedimento com o enunciado como item 0, os
  passos sob tampas que abrem segurando (700 ms) e Soluções no fim (1500 ms); trilho de passos, Monaco
  e painel de anunciadores; no celular, só leitura. **Rodar** (casos visíveis, Ctrl+Enter) e
  **Submeter** (todos, Ctrl+Shift+Enter; dos ocultos, só o placar) rodam em TS e Python, com o
  console. A aba **Histórico** mostra as tentativas, da mais recente para a mais antiga, e carrega o
  código de qualquer uma no editor.
- ✅ **Progresso local** (localStorage), hoje o modo sem login: passos abertos (com o tempo), solução aberta,
  o código de cada linguagem e as submissões (no máximo 30 por problema). O problema conta como
  resolvido no primeiro Submeter com todos os casos passando; a página inicial mostra "Resolvido" ou
  "Tentado".
- ✅ **ADR** da biblioteca de dados no cliente e do shadcn/ui: TanStack Query, sem shadcn/ui
  ([0009](adr/0009-tanstack-query-sem-shadcn.md)).

## Fase 2: API, login e progresso

- ✅ **Postgres** com SQLModel e Alembic (`users`, `problem_progress`, `submissions`, `tutor_messages`).
- ✅ **Login com GitHub** (Authlib), allowlist e cookie JWT; rewrite `/api/*` no Next.
- ✅ **Progresso e submissões** na API (`/progress`, `/submissions`): passos e solução abertos, tempo,
  submissões e o "resolvido", decidido pelo servidor. Com login, o web lê e grava pela API (update
  otimista); sem login, segue no localStorage. Ao entrar, o progresso local é mesclado ao da API
  (e de novo sempre que ele mudar). As dicas (`hintsUsed`) ficam em 0 até o tutor existir.
- ✅ **Fila de revisão** (`GET /review/queue`) e a tela `/review`. O primeiro Submeter todo verde agenda
  a revisão em 3 dias (com passo, solução ou dica) ou 7 (sem ajuda). Depois que ela vence, outro
  Submeter verde reagenda, contando só a ajuda usada depois do vencimento: na revisão, os passos e a
  solução vistos antes aparecem fechados, e reabrir conta como ajuda. A tela mostra os vencidos e as
  próximas revisões; sem login, pede para entrar.

## Fase 3: Tutor de IA (implementado pelo Henrique)

- ✅ **Esqueleto e testes** de `app/llm` e `app/tutor`, escritos pelo agente (testes em `xfail`
  até a implementação; guia em `docs/guias/llm-e-tutor.md`).
- ✅ **`LLMProvider`, adapter da Anthropic e `FakeProvider`**, implementados pelo agente a pedido do
  Henrique, com comentários didáticos ("O que era para fazer" / "O que foi feito").
- ✅ **Contexto e prompts do tutor socrático**, com prompt caching, implementados pelo agente a
  pedido do Henrique, com os mesmos comentários didáticos.
- ✅ **`POST /tutor/chat` (SSE) e `POST /tutor/review`**, com mensagens em `tutor_messages`,
  dicas no progresso e limite de uso por tokens em 1 h e 24 h (429 `TUTOR_LIMIT_REACHED`).
- ✅ **Adapter do Gemini** (#50, ADR 0012), implementado pelo agente a pedido do Henrique, com os
  mesmos comentários didáticos. `LLM_PROVIDER=gemini` usa a chave grátis do Google AI Studio
  enquanto a `ANTHROPIC_API_KEY` não vem.
- ✅ **Gaveta do tutor** no web (Ctrl+I), em streaming, com as dicas no instrumento AJUDA. A
  conversa volta ao recarregar (`GET /tutor/history/{slug}`, sem limite e sem exigir a chave). Sem
  a chave do provedor, a API responde 503 `TUTOR_NOT_CONFIGURED`: a gaveta mostra "tutor
  indisponível" em vez de um erro genérico; sem login, convida a entrar.

## Fase 4: Conteúdo

- ✅ **Telas de trilha e de lição**: `/tracks/[pattern]` mostra a lição (`lesson.mdx`) e os problemas em
  ordem de dificuldade, com o progresso de cada um. A página inicial é organizada por trilha, e as que
  ainda não têm conteúdo aparecem como "Em preparação".
- 🟡 **6 trilhas com lição**: Arrays & Hashing está pronta. Faltam Two Pointers, Sliding Window, Stack,
  Binary Search e Linked List.
- 🟡 **Cerca de 25 problemas** clássicos, com enunciados originais. Há 5, todos de Arrays & Hashing.
- ✅ **Helpers `ListNode` e `TreeNode`** no runner (ADR 0013): o campo `io` do `meta.json` diz
  o que converter entre array e nó, em TS e Python, no editor e no `validate-content`.

## Fase 5: Polimento e deploy

- ⬜ **UI/UX** com a skill impeccable (critique, polish, audit), acessibilidade e modo foco.
- ✅ **Deploy** na Vercel (web), no Render (API, `Dockerfile` que aplica as migrations ao subir e
  `render.yaml`) e no Neon (banco). O workflow `smoke` confere a produção a cada deploy da API e uma
  vez por dia.

## Depois

- ⬜ Trilhas de Árvores, Grafos, Heap, Backtracking e Programação Dinâmica.
- ⬜ Tutor com tool use (rodar os testes) e RAG nas lições.
- ⬜ Multiusuário.
