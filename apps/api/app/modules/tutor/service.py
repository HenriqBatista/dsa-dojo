"""Regras das rotas do tutor: limite de uso, histórico, streaming em SSE e o que fica gravado.

O `app/tutor/service.py` decide *o que* mandar ao LLM (modelo, prompt, contexto). Este módulo
cuida do que está em volta: quanto o usuário já gastou, que histórico entra, como o stream vira
eventos SSE e o que vai para `tutor_messages` e para o progresso.
"""

from collections.abc import Iterator, Sequence
from datetime import datetime, timedelta
from typing import Any

from fastapi.sse import ServerSentEvent
from sqlmodel import Session

from app.config import Settings
from app.db.models import TutorKind, TutorMessage, TutorRole, utcnow
from app.errors import DomainError
from app.llm.provider import LLMError
from app.llm.types import Message, StreamEnd, TextDelta, Usage
from app.modules.progress import repository as progress_repository
from app.modules.tutor import repository
from app.modules.tutor.schemas import (
    ChatIn,
    DeltaEvent,
    DoneEvent,
    ErrorEvent,
    HistoryMessageOut,
    ReviewIn,
    ReviewOut,
    TutorContextIn,
)
from app.tutor.context import REVIEW_QUESTION
from app.tutor.service import TutorService

MAX_HISTORY_MESSAGES = 20
"""Quantas mensagens anteriores do chat entram no prompt. Cada turno reenvia o histórico inteiro
(a API é stateless), então sem teto uma conversa longa encareceria cada nova dica."""

MAX_DISPLAY_MESSAGES = 100
"""Quantas mensagens a gaveta mostra ao abrir. Só leitura: não vai para o LLM, não custa tokens."""

TUTOR_LIMIT_REACHED = "TUTOR_LIMIT_REACHED"
TUTOR_UNAVAILABLE = "TUTOR_UNAVAILABLE"
UNAVAILABLE_MESSAGE = "O tutor não conseguiu responder agora. Tente de novo em instantes."

HOUR = timedelta(hours=1)
DAY = timedelta(days=1)


def check_limit(session: Session, user_id: int, settings: Settings, now: datetime) -> None:
    """Levanta 429 `TUTOR_LIMIT_REACHED` se o usuário já passou do teto de tokens.

    São duas janelas *móveis* (as últimas 1 h e as últimas 24 h, contadas de `now`), e não "o dia
    de hoje": não existe um horário em que tudo zera e dá para gastar o dobro de uma vez. A hora
    segura uma rajada; o dia, o total. A checagem é *antes* da chamada, então a última resposta
    pode passar um pouco do teto: o limite protege a conta, não precisa ser exato.

    `retryAt` é uma estimativa: quando a mensagem mais antiga da janela sai dela, o uso começa a
    cair. Pode ser que ainda não caia o suficiente, mas é um bom horário para mostrar.
    """
    windows = (
        ("hour", HOUR, settings.tutor_hourly_token_limit),
        ("day", DAY, settings.tutor_daily_token_limit),
    )
    for name, length, limit in windows:
        used, oldest = repository.tokens_since(session, user_id, now - length)
        if used >= limit:
            retry_at = (oldest or now) + length
            raise DomainError(
                TUTOR_LIMIT_REACHED,
                "Você atingiu o limite de uso do tutor. Tente de novo mais tarde.",
                429,
                details={
                    "window": name,
                    "limit": limit,
                    "used": used,
                    "retryAt": retry_at.isoformat(),
                },
            )


def to_history(messages: Sequence[TutorMessage]) -> list[Message]:
    """Converte as linhas do banco em `Message`, começando sempre por uma do usuário.

    As APIs (Claude e Gemini) exigem que a conversa comece com `user`. Ao cortar o histórico nas
    últimas N mensagens, a primeira pode ser uma resposta (`assistant`) cuja pergunta ficou de
    fora; ela sai.
    """
    history = [Message(m.role.value, m.content) for m in messages]
    while history and history[0].role != "user":
        history.pop(0)
    return history


def load_history(session: Session, user_id: int, problem_slug: str) -> list[Message]:
    """O histórico do chat do problema: só `kind=chat`, só do usuário, as últimas mensagens."""
    rows = repository.recent_chat_history(session, user_id, problem_slug, MAX_HISTORY_MESSAGES)
    return to_history(rows)


def chat_history(session: Session, user_id: int, problem_slug: str) -> list[HistoryMessageOut]:
    """A conversa do chat do problema como a gaveta mostra: as últimas mensagens, em ordem.

    Diferente do `load_history`, não corta a resposta órfã do começo: aqui é só exibição.
    """
    rows = repository.recent_chat_history(session, user_id, problem_slug, MAX_DISPLAY_MESSAGES)
    return [HistoryMessageOut.model_validate(row) for row in rows]


def _messages(
    user_id: int,
    data: TutorContextIn,
    kind: TutorKind,
    question: str,
    answer: str,
    usage: Usage,
    asked_at: datetime,
) -> tuple[TutorMessage, TutorMessage]:
    """O par pergunta/resposta que vai para `tutor_messages`.

    A pergunta é gravada sem o código: o histórico guarda só o diálogo, e o código atual vai
    sempre na mensagem nova (ver `build_messages`). Os tokens ficam na resposta, que é onde o
    `Usage` chega. A entrada conta tudo (cache incluído): é mais simples e erra para o lado seguro.
    """
    step_index = len(data.opened_steps) - 1 if data.opened_steps else None
    common: dict[str, Any] = {
        "user_id": user_id,
        "problem_slug": data.problem_slug,
        "kind": kind,
        "step_index": step_index,
    }
    question_row = TutorMessage(
        **common, role=TutorRole.USER, content=question, created_at=asked_at
    )
    answer_row = TutorMessage(
        **common,
        role=TutorRole.ASSISTANT,
        content=answer,
        input_tokens=usage.input_tokens + usage.cache_read_tokens + usage.cache_write_tokens,
        output_tokens=usage.output_tokens,
        created_at=utcnow(),
    )
    return question_row, answer_row


def _sse(event: str, payload: DeltaEvent | DoneEvent | ErrorEvent) -> ServerSentEvent:
    # Dict em camelCase: o FastAPI serializaria o modelo com `model_dump_json()`, sem os aliases.
    return ServerSentEvent(event=event, data=payload.model_dump(mode="json", by_alias=True))


def stream_chat(
    session: Session, user_id: int, data: ChatIn, tutor: TutorService
) -> Iterator[ServerSentEvent]:
    """Uma dica em streaming: vários `event: delta` e, no fim, um `done` ou um `error`.

    Nada é gravado até o `StreamEnd`. Se o provedor falhar no meio (ou o usuário fechar a aba, o
    que fecha o gerador), não fica uma pergunta sem resposta no histórico, nem dica contada sem
    resposta. A gravação das mensagens e o `hints_used += 1` vão no mesmo commit: ou os dois, ou
    nenhum.
    """
    asked_at = utcnow()
    history = load_history(session, user_id, data.problem_slug)
    parts: list[str] = []
    end: StreamEnd | None = None
    try:
        for event in tutor.stream_hint(data.to_context(), history, data.message):
            if isinstance(event, TextDelta):
                parts.append(event.text)
                yield _sse("delta", DeltaEvent(text=event.text))
            else:
                end = event
    except LLMError:
        yield _sse("error", ErrorEvent(code=TUTOR_UNAVAILABLE, message=UNAVAILABLE_MESSAGE))
        return
    if end is None:
        # O contrato do provider promete um `StreamEnd`; sem ele, não há uso para gravar.
        yield _sse("error", ErrorEvent(code=TUTOR_UNAVAILABLE, message=UNAVAILABLE_MESSAGE))
        return

    question, answer = _messages(
        user_id, data, TutorKind.CHAT, data.message, "".join(parts), end.usage, asked_at
    )
    repository.add_messages(session, question, answer)
    progress, _ = progress_repository.get_or_create_progress(session, user_id, data.problem_slug)
    progress.hints_used += 1
    progress_repository.save(session, progress)
    session.commit()
    yield _sse("done", DoneEvent(stop_reason=end.stop_reason, hints_used=progress.hints_used))


def review(session: Session, user_id: int, data: ReviewIn, tutor: TutorService) -> ReviewOut:
    """A revisão da solução. Fica gravada (conta no limite), mas não é dica: não mexe no
    `hints_used`, e o `kind=review` a deixa fora do histórico do chat."""
    asked_at = utcnow()
    try:
        completion = tutor.review(data.to_context())
    except LLMError as exc:
        raise DomainError(TUTOR_UNAVAILABLE, UNAVAILABLE_MESSAGE, 502) from exc

    question, answer = _messages(
        user_id,
        data,
        TutorKind.REVIEW,
        REVIEW_QUESTION,
        completion.text,
        completion.usage,
        asked_at,
    )
    repository.add_messages(session, question, answer)
    session.commit()
    return ReviewOut(text=completion.text, stop_reason=completion.stop_reason)
