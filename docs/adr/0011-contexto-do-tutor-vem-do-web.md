# 0011. O contexto do tutor vem do web, e o limite é por tokens

- **Status:** aceita
- **Data:** 2026-12-21

## Contexto

O `TutorContext` (#15) precisa do título, do enunciado e do texto dos passos já abertos. A API não
conhece o conteúdo: os problemas ficam em `packages/content` (MDX/JSON) e a API só valida o slug.
A #16 também pedia um limite de uso por usuário, para uma conversa sem fim não virar uma conta
alta na Claude API.

## Decisão

- **O web manda o conteúdo no body** de `POST /tutor/chat` e `POST /tutor/review`: `title`,
  `statement`, `openedSteps` (os textos, em ordem), `lang`, `code` e `testSummary`, com tetos de
  tamanho (`app/modules/tutor/schemas.py`).
- **Limite por tokens, em duas janelas móveis**: a soma de entrada + saída de `tutor_messages` na
  última hora e nas últimas 24 h, com os tetos `TUTOR_HOURLY_TOKEN_LIMIT` e
  `TUTOR_DAILY_TOKEN_LIMIT`. Passou de um, `429 TUTOR_LIMIT_REACHED` com a janela e uma estimativa
  de `retryAt`. A checagem roda como dependência, antes de o stream abrir.
- `tutor_messages.kind` (`chat` ou `review`) separa o histórico do chat das revisões. As duas
  contam no limite; **só o chat conta como dica** (`hints_used`).
- O chat grava a pergunta e a resposta só quando o stream termina. Se o provedor falhar no meio,
  nada fica gravado.

## Alternativas descartadas

- **A API ler o `packages/content`:** exigiria parsear MDX em Python ou gerar um JSON no build e
  levá-lo no deploy do Render. O ganho (não confiar no texto do navegador) é pequeno: quem forja o
  enunciado só engana o próprio tutor.
- **Limite por quantidade de mensagens:** mais fácil de explicar, mas não reflete o custo (uma
  revisão no Sonnet custa bem mais que uma dica no Haiku).
- **Uma janela só, por dia:** não segura uma rajada no começo do dia.

## Consequências

O body das rotas do tutor fica maior, e o web precisa ter o texto dos passos abertos à mão. A
entrada conta os tokens do cache pelo valor cheio, o que deixa o limite mais conservador do que o
custo real. O teto vale para o usuário em todos os problemas.
