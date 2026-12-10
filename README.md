# DSA Dojo

> **About (EN):** a personal platform to practice data structures & algorithms by learning the _reasoning_ behind each solution: pattern-based tracks, step-by-step guided reasoning, an in-browser editor that runs TypeScript and Python (Web Worker + Pyodide), and a Socratic AI tutor built with Python, FastAPI and the Claude API. Content and UI are in Brazilian Portuguese.

Plataforma pessoal para estudar **estruturas de dados e algoritmos** aprendendo o _raciocínio_, não só a resposta:
trilhas por padrão de resolução, problemas com raciocínio guiado passo a passo, editor com execução de TS e Python
no navegador e um tutor de IA socrático.

No ar em **[dsa-dojo-project.vercel.app](https://dsa-dojo-project.vercel.app)** (o login é restrito a uma allowlist).

![Tela de problema do Two Sum: o cartão de procedimento à esquerda, com o enunciado aberto e a tampa do próximo passo presa no pé da coluna; o editor e os casos de teste à direita](docs/images/tela-problema.png)

## Como funciona

Travar num problema é uma situação anormal, e para situação anormal existe procedimento. Cada problema é um
**cartão de checklist** que se executa de cima para baixo:

- **Enunciado como item 0.** O problema chega aberto: você lê e tenta no editor antes de qualquer ajuda.
- **Passos sob tampa.** O raciocínio guiado tem sete passos, sempre na mesma ordem: entender → exemplos →
  força bruta → gargalo → ideia-chave → otimização → complexidade. Cada passo fica fechado sob uma tampa
  listrada que **só abre segurando** o botão. O atrito é de propósito: faz você tentar mais um pouco antes de
  pedir ajuda.
- **Ajuda medida.** Cada passo aberto fica registrado com o momento em que você o abriu, e o instrumento
  AJUDA no topo acende na hora. Não é punição: é o dado que vai decidir quando o problema volta para revisão.
- **Soluções como último recurso.** A solução fica no fim do cartão, sob uma tampa vermelha que pede mais
  tempo segurando, e só sai do servidor quando a tampa sobe.

<p align="center">
  <img src="docs/images/tampa-segurando.png" alt="A tampa listrada do passo Gargalo no meio do gesto de segurar: a tinta preta varre o rótulo Segure para abrir" width="560">
</p>

Ao lado do cartão fica a **bancada**: o editor (Monaco, em TypeScript ou Python, com o código salvo no
navegador) e um painel com os casos de teste visíveis. Os casos ocultos rodam só no Submeter.

## Telas

| Tela de problema, tema escuro                                                                                                                                                        | Celular: ler e pensar                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Tela de problema no tema escuro, rolada até os passos: Força bruta aberto aos 6:42, a tampa do passo Gargalo e os passos seguintes travados](docs/images/tela-problema-escuro.png) | ![Tela de problema no celular: o passo Entender o problema aberto, a tampa do passo 2 e os passos seguintes travados](docs/images/celular.png) |

No celular, a tela é para **ler e pensar**: enunciado, passos e soluções funcionam, e o código aparece só
para leitura. Para resolver, o editor fica no computador.

![Página inicial com a lista de problemas](docs/images/inicio.png)

O login é opcional: sem entrar, tudo funciona e o progresso fica no navegador. Entrar com o GitHub guarda
o progresso, a revisão e o tutor na conta.

![Tela de login: o cartão de procedimento "Entrada", com três passos (entrar com GitHub, autorizar o DSA Dojo e voltar aos problemas), o comando "Entrar com GitHub" e "Continuar sem entrar"](docs/images/login.png)

## Estado atual

- ✅ Tela de problema com o cartão de procedimento, as tampas, o trilho de passos e a bancada.
- ✅ Two Sum completo: enunciado original, raciocínio em 7 passos, 10 casos de teste e soluções comentadas em TS e Python.
- ✅ Progresso local (passos abertos, solução aberta e código) no navegador.
- 🟡 **Rodar e Submeter** chegam com o runner (Web Worker + Pyodide), ainda na Fase 1.
- ✅ **Login com GitHub** (allowlist e cookie JWT), com o banco Postgres da API.
- ✅ **Deploy**: web na Vercel, API no Render e banco no Neon, com smoke test diário.
- ⬜ Progresso na API e fila de revisão (Fase 2).
- ⬜ **Tutor de IA socrático** (Fase 3).

O roadmap completo está em [`docs/tarefas-futuras.md`](docs/tarefas-futuras.md).

## Estrutura

| Pasta              | O que é                                                        |
| ------------------ | -------------------------------------------------------------- |
| `apps/web`         | Next.js (App Router) + Tailwind + Monaco                       |
| `apps/api`         | FastAPI (uv): auth, progresso, tutor de IA                     |
| `packages/content` | Lições e problemas (MDX/JSON) + validação                      |
| `packages/runner`  | Execução de código do usuário (Worker + Pyodide), comparadores |
| `docs/adr`         | Decisões de arquitetura                                        |

## Rodando localmente

Requisitos: Node 20+, pnpm, Python 3.12, [uv](https://docs.astral.sh/uv/), Docker.

```bash
pnpm install
docker compose up -d          # Postgres
pnpm dev                      # web em http://localhost:3000 (o Two Sum fica em /problems/two-sum)
cd apps/api && uv sync && uv run alembic upgrade head && uv run fastapi dev app/main.py   # API em http://localhost:8000
```

Para o login funcionar localmente:

1. Crie um OAuth App no GitHub (Settings › Developer settings › OAuth Apps), com homepage
   `http://localhost:3000` e callback `http://localhost:3000/api/auth/callback`. O callback passa pelo
   rewrite `/api/*` do web, para o cookie ficar no mesmo domínio.
2. Copie `apps/api/.env.example` para `apps/api/.env` e preencha `GITHUB_CLIENT_ID`,
   `GITHUB_CLIENT_SECRET` e `ALLOWED_GITHUB_LOGINS` (o seu login do GitHub).

## Qualidade

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm validate-content
cd apps/api && uv run ruff check . && uv run pytest
```

## Produto, design e decisões

- Produto: [`apps/web/PRODUCT.md`](apps/web/PRODUCT.md)
- Design system (tokens, tipografia, componentes e regras): [`apps/web/DESIGN.md`](apps/web/DESIGN.md)
- Roadmap: [`docs/tarefas-futuras.md`](docs/tarefas-futuras.md)
- Decisões de arquitetura: [`docs/adr/`](docs/adr/README.md)
- Instruções para agentes de IA: [`AGENTS.md`](AGENTS.md)
