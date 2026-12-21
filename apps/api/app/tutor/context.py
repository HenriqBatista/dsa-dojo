"""Montagem do contexto do tutor (*context engineering*). Implementado pelo agente na #15.

A pergunta central é: o que entra no prompt, e em que ordem? A ordem é guiada pelo **prompt
caching**: a API reaproveita um *prefixo* idêntico, então o que é estável vem primeiro e o que
muda a cada turno vem por último.

    system  [1] prompt fixo do tutor          (cache: igual para todos os problemas)
            [2] o problema: enunciado e passos (cache: igual enquanto o usuário não abre um passo)
    messages    histórico da conversa          (cresce a cada turno)
                última mensagem do usuário     (código atual, testes e a pergunta: muda sempre)

Se o código fosse para o system, cada tecla digitada invalidaria o cache de tudo.

Os comentários "O que era para fazer" / "O que foi feito" marcam os pontos que eram do Henrique.
"""

from collections.abc import Sequence
from dataclasses import dataclass

from app.db.models import Lang
from app.llm.types import Message, SystemBlock
from app.tutor.prompts import SOCRATIC_SYSTEM_PROMPT

# Tags XML que delimitam o que veio do usuário. Elas separam os dados das instruções, o que
# ajuda o modelo a entender a estrutura e a resistir a prompt injection.
PROBLEM_TAG = "problema"
USER_CODE_TAG = "codigo_do_usuario"
TEST_RESULTS_TAG = "resultado_dos_testes"
QUESTION_TAG = "pergunta"

# Tags internas do bloco do problema (não vêm do usuário, então não precisam ser públicas).
_TITLE_TAG = "titulo"
_STATEMENT_TAG = "enunciado"
_STEPS_TAG = "passos_abertos"

NO_STEPS_OPENED = "Nenhum passo do raciocínio guiado foi aberto ainda."
"""O que o bloco do problema diz quando o usuário ainda não abriu nenhum passo."""

REVIEW_QUESTION = (
    "Os testes passam. Revise a minha solução: corretude, complexidade de tempo e espaço, "
    "legibilidade e um padrão alternativo."
)
"""O pedido que vai em `<pergunta>` na revisão, já que ali o usuário não digita nada."""


@dataclass(frozen=True)
class TutorContext:
    """Tudo o que o tutor sabe sobre o momento do usuário num problema.

    De onde vem (do request do web ou lido do conteúdo pela API) é decidido na #16.
    `opened_steps` traz só os passos que o usuário já abriu, em ordem; `test_summary` é o resumo do
    último Rodar ou Submeter, ou `None` se ele ainda não rodou.
    """

    problem_slug: str
    title: str
    statement: str
    opened_steps: list[str]
    lang: Lang
    code: str
    test_summary: str | None = None


def _tag(name: str, body: str, **attrs: str) -> str:
    """Embrulha `body` numa tag XML: `<name a="x">`, o corpo numa linha própria e `</name>`.

    O corpo vai entre quebras de linha para que código de várias linhas fique legível e a tag de
    fechamento nunca grude na última linha do usuário.
    """
    # O que foi feito: um helper só, para todas as tags saírem no mesmo formato. Formato estável é
    # requisito do cache: se o bloco do problema saísse com espaços diferentes de uma chamada para
    # outra, seria cache miss. `**attrs` coleta os argumentos nomeados num dict, e os dicts do
    # Python guardam a ordem de inserção, então os atributos saem sempre na mesma ordem.
    attributes = "".join(f' {key}="{value}"' for key, value in attrs.items())
    return f"<{name}{attributes}>\n{body}\n</{name}>"


def build_system(ctx: TutorContext, prompt: str = SOCRATIC_SYSTEM_PROMPT) -> list[SystemBlock]:
    """Monta o system em dois blocos, nesta ordem, os dois com `cache=True`:

    1. `prompt` exatamente como veio (o prompt fixo do tutor ou o de revisão).
    2. O problema, dentro de `<problema slug="...">`: o título, o enunciado e os passos abertos,
       em ordem (ou a indicação de que nenhum foi aberto).

    Dois breakpoints porque o bloco 1 é o mesmo em todos os problemas: trocar de problema ainda
    reaproveita o cache dele. O código e os testes **não** entram aqui (ver `build_messages`).

    Lembrete: abaixo de 512 tokens o prefixo não é cacheado, e a API não avisa.
    """
    # O que era para fazer: o prefixo estável do contexto, em dois blocos cacheados.
    # O que foi feito: o bloco 2 usa só campos que não mudam enquanto o usuário digita (slug,
    # título, enunciado e passos). `ctx.code` e `ctx.test_summary` ficam de fora de propósito: é o
    # que o `test_system_does_not_change_when_code_or_tests_change` protege. Os passos são
    # numerados para o modelo poder citá-los ("como no passo 2...").
    if ctx.opened_steps:
        steps = "\n".join(f"{n}. {step}" for n, step in enumerate(ctx.opened_steps, start=1))
    else:
        steps = NO_STEPS_OPENED

    problem = "\n".join(
        [
            _tag(_TITLE_TAG, ctx.title),
            _tag(_STATEMENT_TAG, ctx.statement),
            _tag(_STEPS_TAG, steps),
        ]
    )
    return [
        SystemBlock(prompt, cache=True),
        SystemBlock(_tag(PROBLEM_TAG, problem, slug=ctx.problem_slug), cache=True),
    ]


def _user_turn(ctx: TutorContext, question: str) -> str:
    """O texto da nova mensagem do usuário: o código, os testes (se houver) e a pergunta."""
    # O que foi feito: a parte comum de `build_messages` e `build_review_messages`, para as duas
    # usarem exatamente as mesmas tags. A pergunta fica na mesma linha das tags (sem `_tag`)
    # porque é texto curto e o teste confere essa forma exata. A pergunta vem por último: o modelo
    # tende a dar mais peso ao fim do prompt, e é ela que ele precisa responder.
    parts = [_tag(USER_CODE_TAG, ctx.code, lang=ctx.lang)]
    if ctx.test_summary is not None:
        parts.append(_tag(TEST_RESULTS_TAG, ctx.test_summary))
    parts.append(f"<{QUESTION_TAG}>{question}</{QUESTION_TAG}>")
    return "\n\n".join(parts)


def build_messages(
    ctx: TutorContext, history: Sequence[Message], user_message: str
) -> list[Message]:
    """Devolve o histórico seguido de uma nova mensagem do usuário.

    O histórico entra intacto e na ordem (são os turnos anteriores, guardados em `tutor_messages`).
    A nova mensagem (`role="user"`) junta, nesta ordem:
    - o código atual em `<codigo_do_usuario lang="ts">...</codigo_do_usuario>`;
    - o resultado dos testes em `<resultado_dos_testes>`, só se `ctx.test_summary` existir;
    - a pergunta em `<pergunta>...</pergunta>`.

    Só a última mensagem leva o código: o histórico guarda as perguntas, não cópias do código.
    """
    # O que era para fazer: histórico + nova mensagem, sem mexer no histórico.
    # O que foi feito: `[*history, nova]` cria uma lista NOVA (o `*` desempacota os itens). A
    # lista de quem chamou não é alterada, ao contrário de `history.append(...)`. E como o
    # histórico não muda, ele também é prefixo estável: a API aproveita o cache até ali.
    return [*history, Message("user", _user_turn(ctx, user_message))]


def build_review_messages(ctx: TutorContext) -> list[Message]:
    """A conversa da revisão: uma única mensagem do usuário com o código e os testes.

    Usa as mesmas tags de `build_messages` e, em `<pergunta>`, pede a revisão da solução.
    """
    # O que era para fazer: a revisão é uma conversa de um turno só, sem histórico.
    # O que foi feito: reaproveita `_user_turn` com o pedido fixo `REVIEW_QUESTION`.
    return [Message("user", _user_turn(ctx, REVIEW_QUESTION))]
