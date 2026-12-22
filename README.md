<p align="center">
  <a href="https://dsa-dojo-project.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-escuro.png">
      <img src="docs/images/banner-claro.png" alt="DSA Dojo: aprenda o raciocínio, não a resposta. Ao lado, os sete passos de um problema, com a tampa listrada do passo 4, Gargalo, ainda fechada.">
    </picture>
  </a>
</p>

<p align="center">
  <b><a href="https://dsa-dojo-project.vercel.app/problems/two-sum">Experimentar no navegador</a></b> ·
  <a href="#decisões-técnicas">Decisões técnicas</a> ·
  <a href="docs/como-rodar.md">Como rodar o projeto</a>
</p>

> **In English:** DSA Dojo is a personal platform for practicing data structures and algorithms by learning the _reasoning_ behind each solution. It has step-by-step guided reasoning, an in-browser editor that runs TypeScript and Python, spaced review, and a Socratic AI tutor (Claude or Gemini) that answers with questions instead of code. Built with Next.js, FastAPI and Postgres. The interface is in Brazilian Portuguese.

![Demonstração: o botão do passo Gargalo é segurado até a tampa abrir, o texto do passo aparece e o código roda, com todos os casos de teste passando](docs/images/demo.gif)

## Por que existe

Eu entendia os conceitos de estruturas de dados, mas travava na hora de escrever o algoritmo em testes
técnicos. Decorar respostas não resolve isso: o que falta é o caminho até elas.

O DSA Dojo treina o que fica entre o enunciado e o código. Cada problema é um **cartão de procedimento** com
sete passos, sempre na mesma ordem: entender, exemplos, força bruta, gargalo, ideia-chave, otimização e
complexidade.

## Como funciona

### A ajuda custa um gesto

Os passos ficam fechados sob uma tampa listrada, que só abre **segurando** o botão. O atrito é de propósito:
dá tempo de tentar mais um pouco. Cada passo aberto fica registrado, e a solução é sempre o último recurso.

### O código roda no navegador

TypeScript e Python rodam na própria página, sem servidor. **Rodar** testa os casos visíveis; **Submeter**
testa também os ocultos. Um loop infinito não trava a aba: a execução é encerrada por tempo.

### O tutor de IA pergunta, não responde

O tutor vê o enunciado, os passos já abertos, o código e o resultado dos testes. Com isso, devolve a próxima
pergunta. Código completo, só se você pedir com todas as letras.

![O tutor ao lado do editor: diante de uma solução O(n²) que passa nos testes, ele elogia a força bruta e pergunta onde ela gasta tempo repetindo trabalho](docs/images/tutor.png)

### O problema volta na hora certa

Quem resolveu com ajuda revê o problema em 3 dias. Quem resolveu sozinho, em 7.

![Tela de revisão: o Two Sum, resolvido com ajuda, agendado para três dias depois](docs/images/revisao.png)

### No tema escuro e no celular

No celular, a tela é para ler e pensar: o editor fica no computador.

<p align="center">
  <img src="docs/images/tela-problema-escuro.png" alt="Tela de problema no tema escuro, com os passos à esquerda, o editor à direita e todos os casos de teste passando" width="74%">
  <img src="docs/images/celular.png" alt="Tela de problema no celular, com o passo Entender o problema aberto" width="21.5%">
</p>

**Dá para usar sem conta:** os passos, o editor e os testes funcionam, e o progresso fica no navegador. O tutor
e a revisão precisam de login com o GitHub, por enquanto restrito a contas autorizadas.

## Por dentro

```mermaid
flowchart LR
  subgraph browser["Navegador"]
    ui["Next.js + Monaco"]
    ts["Web Worker<br>TypeScript"]
    py["Web Worker<br>Python (Pyodide)"]
    ui --> ts
    ui --> py
  end
  ui -->|"/api, com streaming"| api["FastAPI"]
  api --> db[("Postgres")]
  api --> llm["Claude ou Gemini"]
```

| Parte     | Tecnologias                                                      |
| --------- | ---------------------------------------------------------------- |
| Web       | Next.js, React, TypeScript, Tailwind CSS, Monaco, TanStack Query |
| API       | Python, FastAPI, SQLModel, Alembic, Postgres                     |
| IA        | Claude e Gemini, com respostas em streaming (SSE)                |
| Qualidade | Vitest, pytest, Biome, ruff e GitHub Actions                     |
| Produção  | Vercel (web), Render (API) e Neon (banco), com smoke test diário |

## Decisões técnicas

Cada decisão de arquitetura tem um registro curto (ADR) com o contexto, as alternativas e o custo aceito.
Algumas delas:

- **O código do usuário nunca chega ao servidor para ser executado.** Rodar em Workers no navegador dispensa
  sandbox e infraestrutura. O custo: os testes ocultos chegam ao cliente, o que é aceitável numa ferramenta de
  estudo. [ADR 0002](docs/adr/0002-execucao-no-navegador.md)
- **O tutor não depende de um provedor de IA.** Uma interface mínima separa a lógica do tutor do Claude e do
  Gemini, e um provedor falso deixa os testes rodarem sem rede e sem gastar tokens.
  [ADR 0010](docs/adr/0010-llm-provider-devolve-uso.md) · [ADR 0012](docs/adr/0012-gemini-como-segundo-provedor.md)
- **O limite de uso do tutor é por tokens, não por mensagens.** Assim ele acompanha o custo real, em janelas de
  1 hora e de 24 horas. [ADR 0011](docs/adr/0011-contexto-do-tutor-vem-do-web.md)
- **O conteúdo também é testado.** A cada PR que mexe no conteúdo, o CI executa as soluções de referência em
  TypeScript e Python contra todos os casos de teste. [ADR 0003](docs/adr/0003-conteudo-curado.md)

[Ver todas as decisões](docs/adr/README.md)

## Estado atual

O app está no ar, e o caminho completo está pronto: resolver, pedir ajuda, submeter, conversar com o tutor e
revisar. O conteúdo está no começo: a primeira trilha, **Arrays & Hashing**, tem a lição e cinco problemas, do
Contains Duplicate ao Top K Frequent Elements, com enunciados originais, sete passos e soluções comentadas nas duas
linguagens. O próximo passo é escrever as outras trilhas, como Two Pointers, Sliding Window e Binary Search.

O projeto também é o meu laboratório de Python e LLMs, e é desenvolvido com agentes de IA. As regras que eles
seguem estão no [`AGENTS.md`](AGENTS.md).

## Para saber mais

- [Como rodar o projeto](docs/como-rodar.md)
- [Roadmap](docs/tarefas-futuras.md)
- [Produto](apps/web/PRODUCT.md) e [design system](apps/web/DESIGN.md)
- [Guia de LLMs e do tutor](docs/guias/llm-e-tutor.md)
