"""Regras do tutor: qual modelo, qual prompt e qual contexto. Implementado pelo Henrique na #15.

O serviço não toca no banco nem no HTTP. Gravar as mensagens, contar os tokens para o limite
de uso e transformar o stream em SSE ficam no `modules/tutor` da #16. Assim ele é testável só
com o `FakeProvider`.
"""

from collections.abc import Iterator, Sequence

from app.llm.provider import LLMProvider
from app.llm.types import Completion, Message, StreamEvent
from app.tutor.context import TutorContext

HINT_MAX_TOKENS = 1024
"""Teto de uma dica. Dica boa é curta, e o teto também limita o custo de cada resposta."""

REVIEW_MAX_TOKENS = 2048
"""Teto da revisão, que comenta a corretude, a complexidade e o estilo."""


class TutorService:
    """O tutor socrático, sobre qualquer `LLMProvider` (o da Anthropic ou o fake dos testes)."""

    def __init__(self, provider: LLMProvider) -> None:
        self.provider = provider

    def hint(
        self, ctx: TutorContext, history: Sequence[Message], user_message: str
    ) -> Completion:
        """Uma dica, sem streaming: `Model.HINT`, `HINT_MAX_TOKENS`, `build_system(ctx)` e
        `build_messages(ctx, history, user_message)`. O `LLMError` do provider sobe sem tratamento.
        """
        raise NotImplementedError("Henrique implementa na #15")

    def stream_hint(
        self, ctx: TutorContext, history: Sequence[Message], user_message: str
    ) -> Iterator[StreamEvent]:
        """Igual ao `hint`, mas repassa os eventos do `provider.stream` sem alterar nada."""
        raise NotImplementedError("Henrique implementa na #15")

    def review(self, ctx: TutorContext) -> Completion:
        """A revisão da solução: `Model.REVIEW`, `REVIEW_MAX_TOKENS`,
        `build_system(ctx, REVIEW_SYSTEM_PROMPT)` e `build_review_messages(ctx)`.
        """
        raise NotImplementedError("Henrique implementa na #15")
