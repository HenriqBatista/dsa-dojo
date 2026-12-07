# ADR 0004 — Tutor com Claude atrás de um LLMProvider mínimo

- **Status:** aceita (2026-12-07)

## Contexto
O tutor precisa de LLM; o Henrique quer aprender Python/LLM e testar sem gastar tokens.

## Decisão
Interface mínima `chat(messages, system, model) -> str` e `stream(...)`. Só o adapter Anthropic (Haiku 5.5 para dicas, Sonnet 5.5 para revisão) e um `FakeProvider` para testes. Sem tool use nem visão no início. Tutor socrático com contexto do problema e streaming via SSE.

## Consequências
Trocar de provedor depois é só escrever outro adapter. Os testes não dependem de rede.
