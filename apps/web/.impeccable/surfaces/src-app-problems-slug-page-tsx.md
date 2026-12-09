---

version: 1
slug: "src-app-problems-slug-page-tsx"
primary_target: "src/app/problems/[slug]/page.tsx"
related_targets: ["src/features/problem"]
---

# Tela de problema (`/problems/[slug]`)

Modo: Operate. Quem chega: o estudante numa sessão no desktop, travado entre entender o problema e
escrever o algoritmo; o visitante do portfólio, sem login. Tarefa: chegar a uma solução correta
abrindo o mínimo de passos. No celular: ler e pensar, sem editor.

Decisões confirmadas (07/12/2026):

- Raciocínio como trilho: enunciado e raciocínio viram um checklist único (item 0 = enunciado,
  passos 1–7, Soluções como último item sob tampa mais pesada). Histórico é uma vista secundária.
- Atrito intencional: cada passo fica sob uma tampa que só sobe segurando ~700 ms (mouse, toque
  longo, Espaço/Enter seguro). `prefers-reduced-motion` remove a animação, não o segurar.
- Tema claro como principal; escuro como "iluminação noturna de cabine".
- Rodar e Submeter desabilitados com "Runner em construção" até o runner da F1.

## Direction contract

THESIS: Travar é uma situação anormal, e para isso existe procedimento. A tela é um cartão de checklist
de cabine que se executa de cima para baixo, com o editor como bancada de teste. Recusa o split pane
de juiz online com o raciocínio escondido numa aba.

OWN-WORLD: Cartão de procedimento impresso em papel frio, tinta quase preta, raio zero, grade feita só
de fios de 1px, neutros presos a uma escala de nove tons. Amarelo e preto listrado existe só nas tampas
de segurança. Lentes de anunciador quadradas, verde e âmbar, sempre com texto em caixa alta condensada.
Pontilhado de checklist ligando cada passo à sua resposta (tempo, estado) em números tabulares.

STORY: O usuário lê o enunciado como item 0, tenta no editor, e quando trava segura uma tampa e vê o
contador de ajuda subir na hora. Entende que ajuda custa, mas não é punição. Sai sabendo quantos passos
precisou.

FIRST VIEWPORT: Faixa de 56px no topo com padrão, título, dificuldade, contador "2/7 passos · 1 dica",
TS/PY, Rodar e Submeter. Coluna esquerda de ~420px: o cartão, com o enunciado aberto e os passos 1–7 em
linhas de checklist sob tampas listradas. Direita: o editor ocupando a altura útil e, embaixo, o painel
de anunciadores (uma lente por caso visível) e o console.

FORM: Manual de procedimentos (QRH + painel de anunciadores), posição 5 da lista ordenada, seed key
1348a177. Raises: eixo único (Labanotation), tempos tabulados à direita (J-card), raio zero e grade de
fios (anuário), escala fixa de neutros (ficha de laboratório), mobiliário fixo (catálogo).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Em aberto: lições e trilhas herdam este mundo; o tutor (F3) usa a gaveta lateral no mesmo vocabulário.

## Adaptações registradas (finish review, 07/12/2026)

- Dificuldade e padrão ficam na tabela de mobiliário fixo do cartão (PADRÃO / DIFICULDADE / PASSOS),
  e não na faixa do topo: é o mobiliário fixo do raise do catálogo, sempre no mesmo lugar do cartão.
- TS/PY fica no cabeçalho da bancada: a linguagem pertence ao editor, e no celular (sem editor) o
  seletor não tem função.
- O contador de dicas entra com o tutor (F3); hoje a faixa mostra só passos e solução.
- Quando a linha do próximo passo sai da tela, a tampa dele fica presa no pé da coluna, cumprindo o
  FIRST VIEWPORT (uma tampa listrada sempre visível) mesmo com enunciados longos.
