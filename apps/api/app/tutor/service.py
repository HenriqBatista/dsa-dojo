"""Regras do tutor: qual modelo, qual prompt e qual contexto. Implementado pelo agente na #15.

O serviço não toca no banco nem no HTTP. Gravar as mensagens, contar os tokens para o limite
de uso e transformar o stream em SSE ficam no `modules/tutor` da #16. Assim ele é testável só
com o `FakeProvider`.

Os comentários "O que era para fazer" / "O que foi feito" marcam os pontos que eram do Henrique.
"""

from collections.abc import Iterator, Sequence

from app.llm.provider import LLMProvider
from app.llm.types import Completion, Message, Model, StreamEvent
from app.tutor.context import (
    TutorContext,
    build_messages,
    build_review_messages,
    build_system,
)
from app.tutor.prompts import REVIEW_SYSTEM_PROMPT

HINT_MAX_TOKENS = 1024
"""Teto de uma dica. Dica boa é curta, e o teto também limita o custo de cada resposta."""

REVIEW_MAX_TOKENS = 2048
"""Teto da revisão, que comenta a corretude, a complexidade e o estilo."""


class TutorService:
    """O tutor socrático, sobre qualquer `LLMProvider` (o da Anthropic ou o fake dos testes)."""

    def __init__(self, provider: LLMProvider) -> None:
        self.provider = provider

    def hint(self, ctx: TutorContext, history: Sequence[Message], user_message: str) -> Completion:
        """Uma dica, sem streaming: `Model.HINT`, `HINT_MAX_TOKENS`, `build_system(ctx)` e
        `build_messages(ctx, history, user_message)`. O `LLMError` do provider sobe sem tratamento.
        """
        # O que era para fazer: juntar modelo, prompt e contexto numa chamada.
        # O que foi feito: o serviço só *decide* (Haiku, teto de 1024, prompt socrático) e delega a
        # montagem ao `context.py` e a chamada ao provider. Não há `try/except`: quem sabe traduzir
        # o `LLMError` em resposta HTTP é a rota da #16.
        return self.provider.chat(
            build_messages(ctx, history, user_message),
            build_system(ctx),
            Model.HINT,
            HINT_MAX_TOKENS,
        )

    def stream_hint(
        self, ctx: TutorContext, history: Sequence[Message], user_message: str
    ) -> Iterator[StreamEvent]:
        """Igual ao `hint`, mas repassa os eventos do `provider.stream` sem alterar nada."""
        # O que era para fazer: repassar o stream do provider.
        # O que foi feito: `yield from` entrega, um a um, cada item de outro iterador, como um
        # `for event in ...: yield event` mais curto. Com isso esta função também vira um gerador:
        # nada roda (nem a montagem do contexto, nem a chamada) até alguém iterar, e um `LLMError`
        # no meio do stream sobe para quem está iterando, que é a rota SSE da #16.
        yield from self.provider.stream(
            build_messages(ctx, history, user_message),
            build_system(ctx),
            Model.HINT,
            HINT_MAX_TOKENS,
        )

    def review(self, ctx: TutorContext) -> Completion:
        """A revisão da solução: `Model.REVIEW`, `REVIEW_MAX_TOKENS`,
        `build_system(ctx, REVIEW_SYSTEM_PROMPT)` e `build_review_messages(ctx)`.
        """
        # O que foi feito: o mesmo formato do `hint`, trocando o modelo (Sonnet, mais forte), o
        # teto e o prompt. O bloco 2 (o problema) é o mesmo da dica, mas o cache não é dividido
        # entre os dois: o bloco 1 é outro texto, então o prefixo já começa diferente.
        return self.provider.chat(
            build_review_messages(ctx),
            build_system(ctx, REVIEW_SYSTEM_PROMPT),
            Model.REVIEW,
            REVIEW_MAX_TOKENS,
        )
