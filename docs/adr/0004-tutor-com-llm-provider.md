# 0004. Tutor com Claude por trás de um LLMProvider mínimo

- **Status:** aceita; a assinatura da interface foi substituída por [0010](0010-llm-provider-devolve-uso.md), e "só o adapter da Anthropic", por [0012](0012-gemini-como-segundo-provedor.md)
- **Data:** 2026-12-07

## Contexto

O tutor precisa de um LLM. O Henrique quer aprender Python e integração com LLM, e os testes não
podem gastar tokens nem depender da rede.

## Decisão

Interface mínima em `apps/api/app/llm/provider.py`: `chat(messages, system, model) -> str` e
`stream(...)`. Só o adapter da Anthropic (SDK `anthropic`; Haiku 5.5 para dicas, Sonnet 5.5 para
revisão), mais um `FakeProvider` para os testes. Sem tool use nem visão no começo. O tutor é
socrático, recebe o contexto do problema (enunciado, passo atual, código, resultado dos testes) e
responde em streaming por SSE.

## Alternativas descartadas

- **OpenAI:** o Henrique já usa no trabalho; aprenderia menos.
- **Modelo local (Ollama):** de graça, mas pior como tutor e difícil de publicar.
- **Abstração ampla (tools, visão, vários provedores):** antes da hora. O que se paga já é a troca
  pelo `FakeProvider` nos testes.

## Consequências

Trocar de provedor é escrever outro adapter. Os testes rodam offline. Tool use e RAG ficam para depois.
