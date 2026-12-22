# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Estudante principal (o Henrique, único usuário logado por enquanto).** Entende os conceitos de
  estruturas de dados e algoritmos, mas trava na hora de transformar a ideia em código durante testes
  técnicos. Usa o DSA Dojo para treinar o caminho do problema até o algoritmo, não para decorar
  respostas. Precisa de foco, de ajuda graduada e de um registro honesto de quanta ajuda usou.
- **Visitante sem login (vindo do portfólio).** Recrutador, colega ou quem achou o repositório.
  Navega pelas trilhas e pelos problemas, lê o raciocínio e roda código no navegador. Progresso,
  submissões gravadas, revisão e tutor exigem login. O visitante precisa entender o que é o produto e
  experimentá-lo de verdade sem criar conta.

## Product Purpose

Plataforma para estudar estruturas de dados e algoritmos aprendendo o **raciocínio** que leva à
solução. Cada problema conduz por passos desbloqueáveis (entender → exemplos → força bruta →
gargalo → ideia-chave → otimização → complexidade) antes da solução, com um editor que executa
TypeScript e Python no navegador e um tutor de IA socrático.

Sucesso: o estudante consegue, sozinho e sob pressão de tempo, chegar a um algoritmo correto e
explicar a complexidade, e precisa de cada vez menos passos e dicas para isso. Também é o laboratório
do Henrique para aprender Python e LLMs, e uma peça pública de portfólio.

## Positioning

Não é um banco de questões nem um juiz online. O diferencial é o **raciocínio guiado e medido**: os
passos abrem um a um, o tutor responde com perguntas em vez de código e o progresso registra quanta
ajuda foi usada (passos abertos, dicas pedidas), alimentando a fila de revisão. O conteúdo é curado,
organizado por padrão de resolução (Two Pointers, Sliding Window...) e não por estrutura de dados, e
todos os enunciados são originais.

## Operating Context

- **Uso principal no desktop:** sessões resolvendo problemas no editor (Monaco), com enunciado,
  raciocínio, console e testes lado a lado. Atalhos de teclado (Ctrl+Enter roda, Ctrl+I abre o tutor)
  sempre com alternativa clicável.
- **Celular desde o início do design:** o Henrique acessa os projetos pelo celular. Ler lições,
  enunciados e raciocínios, navegar pelas trilhas e ver a fila de revisão precisam funcionar bem no
  celular. Como o editor fica no celular é uma decisão em aberto.
- **Fluxo do problema:** ler o enunciado → tentar → abrir passos do raciocínio quando travar → pedir
  dicas ao tutor → Rodar (casos visíveis, não grava) → Submeter (todos os casos, grava) → revisão
  espaçada (3 dias se resolveu com ajuda, 7 sem ajuda).
- **Esperas reais:** o Pyodide carrega de forma lazy na primeira execução em Python, e a API no free
  tier do Render tem cold start de alguns segundos. A interface sempre mostra que está esperando.

## Capabilities and Constraints

- Rotas: `/`, `/tracks/[pattern]`, `/problems/[slug]`, `/review`. A tela de problema tem as
  abas Enunciado / Raciocínio / Soluções / Histórico, o editor, o console, os testes e os botões
  Rodar e Submeter. O tutor abre numa gaveta, em streaming.
- O código do usuário roda **só no navegador** (Web Worker para TS/JS, Pyodide para Python), sempre
  com timeout. Loop infinito não trava a aba.
- A solução de referência só é carregada quando o usuário abre a aba Soluções.
- Login com GitHub pela API, com allowlist. Web e API no mesmo domínio (`/api/*`).
- Interface em **português do Brasil, com acentos**. Nomes de padrões e termos técnicos consagrados
  ficam em inglês (Two Pointers, hash map, Big O).
- Sem emoji na interface. Só tokens de cor nos componentes (definidos no DESIGN.md).
- Glossário do domínio (trilha, padrão, problema, raciocínio guiado, passo, caso visível/oculto,
  Rodar × Submeter, dica, revisão) no `AGENTS.md` da raiz. A interface usa esses termos.
- **Em aberto:** o que o visitante vê ao chegar em `/` (vitrine do produto ou direto nas trilhas);
  se o visitante sem login usa o tutor (hoje não, por causa da chave da API); o editor no celular;
  o registro em ADR do acesso sem login (a ADR 0005 trata só do login).

## Brand Commitments

- Nome: **DSA Dojo**. O "Dojo" significa **prática deliberada**: disciplina, repetição e evolução
  medida guiam o tom. Não é uma estética japonesa literal, e não há faixas, mestres nem gamificação
  temática.
- Voz: direta, didática, em português, tratando o usuário por "você". O tutor é socrático: pergunta
  e dá dicas graduais, e só entrega código completo se o usuário pedir explicitamente.
- Ainda não existe logo, ícone nem identidade visual. O visual atual é o template do
  create-next-app e não é referência.

## Evidence on Hand

- O conteúdo ainda está no começo: só a trilha Arrays & Hashing está pronta, com a lição e cinco
  problemas. As trilhas sem conteúdo aparecem na página inicial como "Em preparação".
- Não há usuários, depoimentos, métricas nem resultados. Nenhuma tela pode inventar números de
  alunos, taxas de aprovação, depoimentos ou citações.
- O conteúdo é sempre original: nada copiado de LeetCode, NeetCode ou outros sites.

## Product Principles

1. **Raciocínio antes da resposta.** A interface conduz o pensamento passo a passo, e a solução é
   sempre o último recurso, nunca o atalho em destaque.
2. **Ajuda graduada e honesta.** Cada passo aberto e cada dica pedida ficam visíveis e contam no
   progresso, sem punição e sem esconder.
3. **Foco na sessão de prática.** Durante a resolução, o problema, o código e os testes vêm
   primeiro. Nada compete com eles.
4. **Experimentável por qualquer visitante.** Quem chega pelo portfólio entende e usa o produto
   sem conta. O login acrescenta memória (progresso, revisão, tutor), não destrava o essencial.
5. **Sem fingir.** Esperas, erros e falhas de teste aparecem com clareza, e nenhum dado ou prova
   social é inventado.

## Accessibility & Inclusion

- Resultado de teste nunca depende só da cor: sempre ícone e texto ("Passou" / "Falhou").
- Botão só com ícone tem `aria-label`. Todo atalho de teclado tem alternativa clicável e aparece no
  `title` ou tooltip.
- Leitura confortável no celular para lições, enunciados e raciocínios.
