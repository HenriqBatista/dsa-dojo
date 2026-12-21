"""Montagem do contexto do tutor (*context engineering*). Implementado pelo Henrique na #15.

A pergunta central é: o que entra no prompt, e em que ordem? A ordem é guiada pelo **prompt
caching**: a API reaproveita um *prefixo* idêntico, então o que é estável vem primeiro e o que
muda a cada turno vem por último.

    system  [1] prompt fixo do tutor          (cache: igual para todos os problemas)
            [2] o problema: enunciado e passos (cache: igual enquanto o usuário não abre um passo)
    messages    histórico da conversa          (cresce a cada turno)
                última mensagem do usuário     (código atual, testes e a pergunta: muda sempre)

Se o código fosse para o system, cada tecla digitada invalidaria o cache de tudo.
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


def build_system(ctx: TutorContext, prompt: str = SOCRATIC_SYSTEM_PROMPT) -> list[SystemBlock]:
    """Monta o system em dois blocos, nesta ordem, os dois com `cache=True`:

    1. `prompt` exatamente como veio (o prompt fixo do tutor ou o de revisão).
    2. O problema, dentro de `<problema slug="...">`: o título, o enunciado e os passos abertos,
       em ordem (ou a indicação de que nenhum foi aberto).

    Dois breakpoints porque o bloco 1 é o mesmo em todos os problemas: trocar de problema ainda
    reaproveita o cache dele. O código e os testes **não** entram aqui (ver `build_messages`).

    Lembrete: abaixo de 512 tokens o prefixo não é cacheado, e a API não avisa.
    """
    raise NotImplementedError("Henrique implementa na #15")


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
    raise NotImplementedError("Henrique implementa na #15")


def build_review_messages(ctx: TutorContext) -> list[Message]:
    """A conversa da revisão: uma única mensagem do usuário com o código e os testes.

    Usa as mesmas tags de `build_messages` e, em `<pergunta>`, pede a revisão da solução.
    """
    raise NotImplementedError("Henrique implementa na #15")
