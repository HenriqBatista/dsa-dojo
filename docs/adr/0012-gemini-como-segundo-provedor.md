# 0012. Gemini como segundo provedor do tutor

- **Status:** aceita
- **Data:** 2026-12-22

## Contexto

O ADR 0004 previu um adapter só, o da Anthropic. A `ANTHROPIC_API_KEY` foi adiada, e sem ela o
tutor só funciona com o `FakeProvider`, nos testes. O Google AI Studio oferece um plano grátis
para a API do Gemini, que serve para usar o tutor de verdade enquanto a chave da Anthropic não vem.

Além disso, o `Model` guardava os nomes dos modelos da Anthropic (`claude-haiku-5-5`), o que
prendia o resto do código a um provedor.

## Decisão

- Um segundo adapter, `apps/api/app/llm/gemini_provider.py` (SDK `google-genai`), atrás do mesmo
  `LLMProvider`. O tutor, as rotas, o banco e o web não mudam.
- A variável `LLM_PROVIDER` (`anthropic` | `gemini`, padrão `anthropic`) escolhe o adapter no
  `get_llm_provider`. Só a chave do provedor escolhido é exigida; sem ela, continua o
  `503 TUTOR_NOT_CONFIGURED`.
- O `Model` passa a dizer a **tarefa** (`hint`, `review`), e não o modelo. Cada adapter traduz:
  `ANTHROPIC_MODELS` na Anthropic (Haiku e Sonnet), e `GEMINI_HINT_MODEL` e
  `GEMINI_REVIEW_MODEL` no `Settings` para o Gemini, porque os modelos do plano grátis mudam com
  frequência.
- O `SystemBlock.cache` é ignorado pelo Gemini, que faz cache implícito. O `Usage` desconta da
  entrada os tokens lidos do cache e soma à saída os tokens de raciocínio (thinking). A dica
  roda com o raciocínio mínimo (`thinking_level="minimal"`, o controle dos modelos Gemini 3).
- A Anthropic continua sendo o provedor de destino.

## Alternativas descartadas

- **Groq ou OpenRouter pelo SDK `openai`:** um adapter só serviria para vários provedores, mas os
  modelos grátis são mais fracos como tutor e os limites diários, mais baixos.
- **Ollama (modelo local):** de graça e sem limite, mas pior como tutor e sem como publicar (já
  descartado no ADR 0004).
- **Esperar a chave da Anthropic:** o tutor ficaria sem uso real até lá.

## Consequências

- **Privacidade:** no plano grátis, a Google pode usar os prompts e as respostas, incluindo o
  código do usuário, para treinar modelos. Fica avisado no `.env.example`. É aceitável num
  projeto pessoal.
- Os limites do plano grátis são baixos: um 429 do Gemini vira `LLMError`, e o tutor mostra o
  erro comum de provedor indisponível.
- O cache do Gemini é implícito: não dá para garantir um cache hit, só manter o prefixo estável.
- O `thinking_level` só existe a partir do Gemini 3; o Gemini 2.5 usava `thinking_budget` e já não
  aceita contas novas. Os modelos configurados precisam ser Gemini 3 ou mais novos. Os padrões
  são `gemini-3.5-flash-lite` nos dois papéis, os que responderam nos testes com a chave real.
- Há dois adapters para manter. A interface continua mínima, sem tool use nem visão.
