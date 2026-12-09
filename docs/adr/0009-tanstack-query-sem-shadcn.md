# 0009. TanStack Query no cliente, sem shadcn/ui

- **Status:** aceita
- **Data:** 2026-12-09

## Contexto

A Fase 2 leva o progresso, as submissões e a fila de revisão para a API. O web fala com ela por
`/api/*`, que o `next.config.ts` reescreve para o FastAPI (mesmo domínio, cookie httpOnly). Hoje o
progresso é local, em `features/problem/use-problem-progress.ts` e `progress-store.ts`, e a regra já
vale: nenhum componente chama `fetch`, tudo passa por `lib/api.ts` e pelos hooks de `features/<area>/`.
Falta escolher como esses hooks guardam em cache, invalidam e mostram o estado das chamadas.

O shadcn/ui ficou em aberto até a tela de problema definir o visual. Ela definiu: o `DESIGN.md` tem
design system próprio (raio zero, Nine Tones Rule, lucide-react) e os componentes da F1 foram feitos
à mão.

## Decisão

**Dados: TanStack Query** no cliente, para tudo que vem da API.

- As funções de `lib/api.ts` fazem o `fetch`; os hooks de `features/<area>/` as embrulham com
  `useQuery` e `useMutation`. Componente nenhum importa o TanStack Query direto.
- Submeter invalida as consultas de progresso e de revisão do problema.
- O conteúdo (problemas e lições) continua lido no servidor por `lib/content.ts`, fora do Query.
- O streaming do tutor (SSE) fica fora do Query, num hook próprio.
- A dependência entra no PR da Fase 2, com um `QueryClientProvider` no layout.

**Componentes: sem shadcn/ui.** Os componentes ficam em `components/` (reutilizáveis) e em
`features/<area>/`, seguindo o `DESIGN.md`. Se surgir um primitivo acessível difícil de fazer bem
(diálogo, popover, menu), ele é avaliado caso a caso, perguntando antes de adicionar a dependência
(o Radix isolado é o candidato natural), e vira ADR se passar a ser o padrão.

## Alternativas descartadas

- **SWR:** bom para leitura, mas mutações e updates otimistas (marcar resolvido, avançar a revisão)
  ficam mais manuais.
- **fetch + hooks próprios:** zero dependência, mas cache, deduplicação, invalidação e estados de
  loading e erro escritos à mão.
- **Server Actions como camada principal:** o estado do cliente (resolvido, fila de revisão, histórico)
  precisa reagir na hora, sem recarregar a rota.
- **shadcn/ui:** o estilo base (raio, cores, variantes) teria de ser desfeito para seguir a Nine Tones
  Rule, e os componentes da F1 já existem sem ele.

## Consequências

- Uma dependência a mais na Fase 2 e um provider de cliente no layout.
- A troca do progresso local pela API passa pelos hooks; os componentes não mudam.
- Foco, teclado e `aria` dos componentes próprios são responsabilidade nossa, sem a base de uma
  biblioteca.
