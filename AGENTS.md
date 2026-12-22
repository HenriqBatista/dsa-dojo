# DSA Dojo

Plataforma para estudar **estruturas de dados e algoritmos** aprendendo o _raciocínio_ que leva à
solução, e não decorando respostas. O Henrique entende os conceitos, mas trava na hora de escrever o
algoritmo em testes técnicos. Por isso, cada problema mostra o caminho passo a passo (entender →
exemplos → força bruta → gargalo → ideia-chave → otimização → complexidade) antes da solução. Os
problemas se resolvem num editor com execução de TypeScript e Python no navegador, e um tutor de IA
socrático ajuda sem entregar a resposta.

O projeto também é o laboratório do Henrique para aprender **Python e LLMs** (a API e o tutor), e
fica público como portfólio.

As instruções para agentes ficam nos `AGENTS.md` (raiz, `apps/api`, `apps/web`,
`packages/runner` e `packages/content`), lidos por qualquer agente. Cada pasta tem também um `CLAUDE.md` que só contém
`@AGENTS.md`: o Claude Code procura o `CLAUDE.md` e, com essa linha, importa o `AGENTS.md`.
**Edite sempre o `AGENTS.md`**, nunca o `CLAUDE.md`.

## Estrutura

```
apps/web/          Frontend: Next.js (App Router) + Tailwind + Monaco         → ver apps/web/AGENTS.md
apps/api/          Backend: Python + FastAPI (uv) + SQLModel + tutor de IA     → ver apps/api/AGENTS.md
packages/runner    Execução do código do usuário (Worker + Pyodide), comparadores → ver packages/runner/AGENTS.md
packages/content   Trilhas e problemas (MDX/JSON), schema Zod e validação     → ver packages/content/AGENTS.md
docs/              como-rodar.md (setup), tarefas-futuras.md (roadmap) e adr/ (decisões)
```

JS/TS: **pnpm workspaces**, com os pacotes internos importados como `@dsa-dojo/runner` e
`@dsa-dojo/content`. Python: **uv**, só dentro de `apps/api` (no Windows, `python -m uv` se o `uv`
não estiver no PATH).

## Comandos

```bash
pnpm install
docker compose up -d          # Postgres local
pnpm dev                      # web em http://localhost:3000
pnpm test                     # Vitest em todos os pacotes
pnpm typecheck                # tsc (o web roda next typegen antes)
pnpm lint                     # biome check (pnpm lint:fix corrige)
pnpm validate-content         # schema + soluções de referência contra os testes

cd apps/api
uv sync
uv run fastapi dev app/main.py   # API em http://localhost:8000/docs
uv run pytest
uv run ruff check . && uv run ruff format --check .
```

**Ao terminar uma tarefa:** não rode typecheck, lint e testes por conta própria. **Pergunte** se é
para rodá-los. Se a resposta for sim, só conclua com todos passando. Se algo falhar sem relação com
a sua mudança, avise em vez de "consertar" por conta própria.

## Regras invioláveis

### Execução de código

- O código do usuário roda **só no navegador**: TS/JS num Web Worker e Python no Pyodide, sempre por
  meio de `@dsa-dojo/runner`. Nunca execute código do usuário na API.
- Toda execução tem timeout (o Worker é encerrado com `terminate()`). Loop infinito não pode travar a aba.

### Conteúdo

- **Enunciados originais.** Os problemas clássicos (Two Sum, Valid Parentheses...) são conhecidos,
  mas o texto, os exemplos e os testes são escritos do zero. Nunca copie de LeetCode, NeetCode ou
  outros sites.
- Toda solução de referência (`solution.ts` e `solution.py`) passa em **todos** os casos do próprio
  `tests.json`. O `pnpm validate-content` garante isso.

### Tutor de IA

- O tutor é **socrático**: responde com perguntas e dicas graduais e só entrega código completo se o
  usuário pedir explicitamente.
- A chave `ANTHROPIC_API_KEY` existe **só na API**. O front nunca fala com a Anthropic diretamente.
- **Testes nunca chamam a rede nem o LLM real**: use o `FakeProvider`.

## Nomes e idioma

- **Código em inglês:** identificadores, arquivos, rotas, tabelas, colunas e chaves JSON
  (`problemProgress`, `/submissions`, `tutor_messages`).
- **Texto em português, com acentos:** interface, conteúdo didático, comentários, docs, ADRs e
  commits. Os nomes de padrões e termos técnicos consagrados ficam em inglês: Two Pointers,
  Sliding Window, hash map, Big O.
- TypeScript: `camelCase` para variáveis e funções, `PascalCase` para componentes e tipos, arquivos
  em `kebab-case.ts`, exceto componentes React (`ProblemEditor.tsx`). Python: PEP 8 (`snake_case`,
  módulos em `snake_case.py`).
- JSON da API em `camelCase`; o Pydantic converte para `snake_case` no Python.

## Glossário do domínio

| Termo                 | Código            | Significado                                                                                          |
| --------------------- | ----------------- | ---------------------------------------------------------------------------------------------------- |
| trilha                | `track`           | Sequência de estudo de um padrão: uma lição teórica e problemas em ordem de dificuldade.             |
| padrão                | `pattern`         | Técnica de resolução (Two Pointers, Sliding Window, BFS...). Cada trilha é de um padrão.             |
| problema              | `problem`         | Exercício com enunciado, raciocínio guiado, testes, starters e soluções em TS e Python.              |
| raciocínio guiado     | `reasoning`       | Passos (`<Step>`) que o usuário desbloqueia um a um, até chegar à solução.                           |
| passo                 | `step`            | Uma etapa do raciocínio guiado. Saber quantos passos foram abertos mede quanta ajuda o usuário usou. |
| caso visível / oculto | `TestCase.hidden` | Os visíveis rodam em "Rodar"; os ocultos, só em "Submeter".                                          |
| Rodar × Submeter      | `run` / `submit`  | Rodar testa só os casos visíveis e não grava nada. Submeter testa todos e grava a submissão.         |
| dica                  | `hint`            | Resposta do tutor de IA. A contagem de dicas entra no progresso.                                     |
| revisão               | `review`          | Fila de repetição espaçada: quem resolveu com ajuda revê em 3 dias, sem ajuda em 7.                  |
| linguagem             | `lang`            | `ts` ou `py`.                                                                                        |

## Forma de trabalhar

- Em tarefas grandes (mais de 3 arquivos ou mudança de banco), **apresente um plano curto antes**
  de escrever código.
- Decisão de arquitetura nova vira um ADR em `docs/adr/`: copie o `_modelo.md` e acrescente a linha no
  índice do `README.md`. Para mudar uma decisão, crie um ADR novo e marque o antigo como
  "substituída por NNNN", sem reescrever o texto dele.
- Ao concluir uma funcionalidade, atualize o status dela em `docs/tarefas-futuras.md` no mesmo PR.
- Faça mudanças pequenas e focadas no que foi pedido. Não refatore código sem relação com a tarefa.
- **Não adicione dependência nova sem perguntar.** A stack está definida nos ADRs.
- Não use `any`. Se o tipo for difícil, pergunte ou use `unknown` com validação. No Python, type
  hints são obrigatórios.
- Commits em português, no imperativo e curtos (`Adiciona runner de Python com Pyodide`), **sem a
  linha `Co-Authored-By`**.
- Branches `feat/assunto`, `fix/assunto` ou `chore/assunto`. Nada vai direto na `main`: sempre por PR.
- O trabalho é acompanhado por issues no GitHub. O PR cita a issue que resolve com `Closes #N` na
  descrição, para fechá-la no merge.
- Nunca commite `.env`. Variável nova vai para o `.env.example` com um comentário.
