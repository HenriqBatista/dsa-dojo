# 0010. `LLMProvider` devolve uso de tokens e eventos de stream

- **Status:** aceita; "um adapter só" e o `Model` com os nomes dos modelos foram substituídos por [0012](0012-gemini-como-segundo-provedor.md)
- **Data:** 2026-12-21

## Contexto

O ADR 0004 definiu `chat(messages, system, model) -> str` e `stream(...) -> Iterator[str]`. Ao
escrever o esqueleto (#13), apareceram três necessidades que essa assinatura não cobre:

- O limite de uso do tutor (#16) conta os tokens, e a tabela `tutor_messages` já tem
  `input_tokens` e `output_tokens`. Uma `str` não traz o `usage` da resposta.
- O prompt caching precisa de um breakpoint no fim de cada bloco estável do system, e uma `str`
  única não diz onde colocá-lo.
- No streaming, o uso só é conhecido quando a resposta termina.

## Decisão

Os tipos ficam em `apps/api/app/llm/types.py`:

- `chat(messages, system, model, max_tokens) -> Completion`, com o texto, o `Usage` e o
  `stop_reason`.
- `stream(...) -> Iterator[StreamEvent]`: vários `TextDelta` e, por último, um `StreamEnd` com o
  `Usage`.
- `system: Sequence[SystemBlock]`, em que `SystemBlock(text, cache)` marca o breakpoint de cache.
- `model: Model` (`StrEnum` com `HINT` e `REVIEW`) em vez de uma string solta.

O resto do ADR 0004 continua valendo: um adapter só (Anthropic), o `FakeProvider` nos testes e
nada de tool use nem visão.

## Alternativas descartadas

- **Manter `-> str` e expor o uso num atributo (`provider.last_usage`):** estado escondido,
  frágil com chamadas concorrentes.
- **Generator com valor de retorno (`Generator[str, None, Usage]`):** funciona, mas o valor só
  sai de `StopIteration.value`, o que é pouco legível e fácil de perder.
- **Usar os tipos do SDK `anthropic` direto:** o tutor ficaria preso ao SDK, e o `FakeProvider`
  teria que imitar classes que não são nossas.

## Consequências

A interface fica um pouco maior, mas continua sem nada que o tutor não use. Cada adapter traduz
o `usage` do seu provedor para o `Usage`. Quem consome o stream precisa tratar os dois tipos de
evento.
