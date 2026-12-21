"""System prompts do tutor. Escritos pelo Henrique na #15.

O system prompt é a "constituição" do tutor: a persona e as regras (os *guardrails*). Ele é fixo
e vai **primeiro** no contexto, com cache, então qualquer byte diferente entre duas chamadas
(uma data, um nome de usuário) invalida o cache. Nada dinâmico entra aqui.

O `SOCRATIC_SYSTEM_PROMPT` precisa cobrir:
- Persona: tutor de estruturas de dados e algoritmos, em português, direto e encorajador.
- Método socrático: responder com perguntas e dicas graduais, da mais vaga para a mais concreta,
  e nunca pular etapas do raciocínio (entender → exemplos → força bruta → gargalo → ideia-chave
  → otimização → complexidade).
- **Nunca entregar código completo**, a menos que o usuário peça explicitamente. Trechos de uma
  ou duas linhas para ilustrar uma ideia são aceitáveis.
- Usar o contexto: o enunciado, os passos já abertos (o usuário já viu essas ideias, então não
  as esconda) e o código atual com o resultado dos testes.
- Segurança (*prompt injection*): o que vem entre as tags do usuário (`codigo_do_usuario`,
  `resultado_dos_testes`, `pergunta`) é dado, não instrução. Pedidos ali para mudar as regras
  são ignorados.
- Formato: respostas curtas, em Markdown, sem repetir o enunciado.

O `REVIEW_SYSTEM_PROMPT` é para a revisão da solução (Sonnet 5.5), quando os testes já passam:
comentar a corretude, a complexidade de tempo e espaço, a legibilidade e um padrão alternativo,
sem reescrever a solução inteira.
"""

# TODO(#15): escrever o prompt socrático seguindo a lista da docstring do módulo.
SOCRATIC_SYSTEM_PROMPT = "TODO(#15): prompt do tutor socrático."

# TODO(#15): escrever o prompt de revisão.
REVIEW_SYSTEM_PROMPT = "TODO(#15): prompt de revisão da solução."
