---

name: DSA Dojo
description: Estruturas de dados e algoritmos pelo raciocínio, passo a passo, num cartão de procedimento.
colors:
tone-0: "oklch(97.6% 0.004 145)"
tone-1: "oklch(95% 0.005 145)"
tone-2: "oklch(91% 0.006 145)"
tone-3: "oklch(83.5% 0.007 145)"
tone-4: "oklch(71% 0.008 145)"
tone-5: "oklch(55% 0.009 145)"
tone-6: "oklch(43% 0.01 145)"
tone-7: "oklch(29% 0.01 145)"
tone-8: "oklch(19.5% 0.008 145)"
guard: "oklch(84% 0.17 92)"
guard-ink: "oklch(19.5% 0.008 145)"
guard-heavy: "oklch(55% 0.19 27)"
pass: "oklch(46% 0.11 152)"
pass-lens: "oklch(92% 0.05 152)"
fail: "oklch(50% 0.13 55)"
fail-lens: "oklch(92% 0.06 70)"
typography:
display:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "2.5rem"
fontWeight: 600
lineHeight: 1
letterSpacing: "-0.01em"
wordmark:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "0.9375rem"
fontWeight: 700
letterSpacing: "0.16em"
title:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "0.9375rem"
fontWeight: 600
letterSpacing: "0.06em"
step-number:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "1.125rem"
fontWeight: 600
fontFeature: "tnum"
command:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "0.875rem"
fontWeight: 600
letterSpacing: "0.08em"
label:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "0.75rem"
fontWeight: 600
letterSpacing: "0.12em"
label-sm:
fontFamily: "Barlow Condensed, Barlow, ui-sans-serif, sans-serif"
fontSize: "0.625rem"
fontWeight: 600
letterSpacing: "0.14em"
body:
fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
fontSize: "1rem"
fontWeight: 400
lineHeight: 1.6
body-sm:
fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
fontSize: "0.875rem"
fontWeight: 400
data:
fontFamily: "JetBrains Mono, ui-monospace, monospace"
fontSize: "0.75rem"
fontWeight: 400
lineHeight: 1.625
fontFeature: "tnum"
code:
fontFamily: "JetBrains Mono, ui-monospace, monospace"
fontSize: "0.8125rem"
fontWeight: 400
lineHeight: 1.55
rounded:
none: "0px"
spacing:
hairline: "1px"
gutter: "20px"
gutter-sm: "24px"
indent: "60px"
indent-sm: "68px"
strip: "56px"
bench-header: "44px"
guard: "48px"
lens: "36px"
rail: "52px"
components:
guard-step:
backgroundColor: "{colors.guard}"
textColor: "{colors.guard-ink}"
rounded: "{rounded.none}"
height: "48px"
guard-heavy:
backgroundColor: "{colors.guard-heavy}"
textColor: "{colors.guard-ink}"
rounded: "{rounded.none}"
height: "48px"
guard-plate:
backgroundColor: "{colors.tone-0}"
textColor: "{colors.tone-8}"
typography: "{typography.command}"
rounded: "{rounded.none}"
padding: "0 12px"
annunciator-idle:
backgroundColor: "{colors.tone-1}"
textColor: "{colors.tone-6}"
typography: "{typography.label}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 8px"
annunciator-pass:
backgroundColor: "{colors.pass-lens}"
textColor: "{colors.pass}"
typography: "{typography.label}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 8px"
annunciator-fail:
backgroundColor: "{colors.fail-lens}"
textColor: "{colors.fail}"
typography: "{typography.label}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 8px"
annunciator-error:
backgroundColor: "{colors.fail-lens}"
textColor: "{colors.fail}"
typography: "{typography.label}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 8px"
annunciator-timeout:
backgroundColor: "{colors.fail-lens}"
textColor: "{colors.fail}"
typography: "{typography.label}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 8px"
annunciator-skipped:
backgroundColor: "{colors.tone-1}"
textColor: "{colors.tone-6}"
typography: "{typography.label}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 8px"
segment-active:
backgroundColor: "{colors.tone-8}"
textColor: "{colors.tone-0}"
typography: "{typography.command}"
rounded: "{rounded.none}"
padding: "0 16px"
segment-inactive:
backgroundColor: "{colors.tone-0}"
textColor: "{colors.tone-6}"
typography: "{typography.command}"
rounded: "{rounded.none}"
padding: "0 16px"
segment-inactive-hover:
backgroundColor: "{colors.tone-1}"
textColor: "{colors.tone-8}"
command-outline:
backgroundColor: "{colors.tone-0}"
textColor: "{colors.tone-8}"
typography: "{typography.command}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 12px"
command-outline-hover:
backgroundColor: "{colors.tone-1}"
textColor: "{colors.tone-8}"
command-solid:
backgroundColor: "{colors.tone-8}"
textColor: "{colors.tone-0}"
typography: "{typography.command}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 12px"
command-solid-hover:
backgroundColor: "{colors.tone-7}"
textColor: "{colors.tone-0}"
command-outline-disabled:
backgroundColor: "{colors.tone-0}"
textColor: "{colors.tone-5}"
typography: "{typography.command}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 12px"
command-solid-disabled:
backgroundColor: "{colors.tone-2}"
textColor: "{colors.tone-5}"
typography: "{typography.command}"
rounded: "{rounded.none}"
height: "36px"
padding: "0 12px"
instrument:
backgroundColor: "{colors.tone-0}"
textColor: "{colors.tone-8}"
typography: "{typography.data}"
padding: "0 16px"
rail-station-open:
backgroundColor: "{colors.tone-8}"
textColor: "{colors.tone-0}"
rounded: "{rounded.none}"
size: "28px"
rail-station-heavy-open:
backgroundColor: "{colors.guard-heavy}"
textColor: "{colors.tone-0}"
rounded: "{rounded.none}"
size: "28px"
code-block:
backgroundColor: "{colors.tone-1}"
textColor: "{colors.tone-8}"
typography: "{typography.code}"
rounded: "{rounded.none}"
padding: "14px"
---

# Design System: DSA Dojo

## Overview

**Creative North Star: "O Cartão de Procedimento"**

Travar é uma situação anormal, e para situação anormal existe procedimento. A interface é um cartão de checklist de cabine impresso em papel frio, com tinta quase preta, que se executa de cima para baixo: cada linha tem número, nome, um pontilhado e a resposta à direita (estado ou hora em que foi aberta). O editor é a bancada de teste ao lado, e os resultados aparecem num painel de anunciadores. Nada é decorativo: cada elemento visual é instrumento, fio de grade ou tampa de segurança.

A densidade é de manual técnico: grade feita só de fios de 1px, raio zero, neutros presos a uma escala fixa de nove tons com um leve tom verde-acinzentado (matiz 145). A cor forte existe em poucos lugares e cada um tem significado fixo: amarelo e tinta listrados são tampas de segurança, vermelho listrado é a tampa pesada das Soluções, verde e âmbar são lentes de anunciador. O atrito é intencional: o que custa ajuda (abrir um passo, ver a solução) ou apaga trabalho (restaurar o código) só acontece segurando o controle.

O tema claro é o principal. O escuro é a "iluminação noturna de cabine": a escala de tons se inverte e as tampas continuam amarelas. Até o usuário escolher, o tema segue `prefers-color-scheme`; o botão sol/lua na ponta direita da faixa do topo alterna claro e escuro, e a escolha fica salva no navegador. O tema efetivo vive em `data-theme` no `<html>`, e a variante `dark:` do Tailwind segue esse atributo.

**Key Characteristics:**

- Escala fixa de nove neutros (`--tone-0` papel a `--tone-8` tinta), espelhada no tema escuro.
- Raio zero em tudo; estrutura só com fios de 1px; nenhuma sombra.
- Barlow Condensed em caixa alta espaçada para rótulos, comandos e títulos; Barlow para prosa; JetBrains Mono tabular para dados, tempo e código.
- Listras amarelo-e-tinta só nas tampas; segurar para confirmar ações que custam ajuda ou apagam trabalho.
- Pontilhado de checklist ligando o nome de cada linha à sua resposta.

## Colors

Papel frio e tinta quase preta numa escala de nove passos, com três famílias de sinal que nunca se misturam: tampa, tampa pesada e anunciador.

### Primary

- **Amarelo de Tampa** (`guard`): o fundo das listras de segurança sobre cada passo fechado e das estações correspondentes no trilho. Em forma sólida, só como sinal momentâneo: a seleção de texto (na página e no Monaco) e o acendimento do instrumento AJUDA quando um passo abre. No escuro, `oklch(80% 0.16 90)`.
- **Tinta de Tampa** (`guard-ink`): a faixa escura das listras e a borda da placa central da tampa. No claro é o próprio `tone-8`; no escuro fica escura (`oklch(17% 0.006 145)`) para a listra continuar amarelo-e-preto.

### Secondary

- **Vermelho de Emergência** (`guard-heavy`): só a tampa pesada das Soluções (listras), a estação S aberta no trilho e o aviso "+ solução" no instrumento AJUDA. No escuro, `oklch(62% 0.18 27)`.

### Tertiary

- **Verde de Anunciador** (`pass`) sobre **Lente Verde** (`pass-lens`): lente "Passou". No escuro, `oklch(78% 0.13 152)` sobre `oklch(30% 0.06 152)`.
- **Âmbar de Anunciador** (`fail`) sobre **Lente Âmbar** (`fail-lens`): lente "Falhou" e mensagens de erro de carregamento. No escuro, `oklch(80% 0.13 65)` sobre `oklch(32% 0.06 60)`.

### Neutral

- **Papel** (`tone-0`, alias `paper`): fundo da página, do editor e das células.
- **Papel Sombreado** (`tone-1`): blocos de código, painel de testes, hover de linhas e segmentos, lente em espera.
- **Papel Marcado** (`tone-2`): código inline na prosa, comando sólido desabilitado, seleção inativa do editor.
- **Fio** (`tone-3`, alias `rule`): todos os fios de 1px da grade e as bordas.
- **Grafite Claro** (`tone-4`): pontilhado do checklist, borda tracejada de passo travado, chevrons, números de linha do editor, barra de rolagem.
- **Grafite** (`tone-5`): números de passo, rótulos de instrumento e de mobiliário, estados "Fechado"/"Travado", comentários de código.
- **Grafite Escuro** (`tone-6`): texto auxiliar (dicas sob as tampas, avisos, console).
- **Tinta Suave** (`tone-7`): corpo da prosa do enunciado e dos passos.
- **Tinta** (`tone-8`, alias `ink`): títulos, valores, segmento ativo, varredura do segurar, anel de foco.

No tema escuro a escala inverte: `tone-0` `oklch(17% 0.006 145)`, `tone-1` `oklch(20.5% 0.007 145)`, `tone-2` `oklch(24.5% 0.008 145)`, `tone-3` `oklch(32% 0.009 145)`, `tone-4` `oklch(44% 0.01 145)`, `tone-5` `oklch(61% 0.01 145)`, `tone-6` `oklch(74% 0.009 145)`, `tone-7` `oklch(87% 0.007 145)`, `tone-8` `oklch(95% 0.005 145)`.

### Named Rules

**The Nine Tones Rule.** Todo neutro sai de `tone-0` a `tone-8` (ou dos aliases `paper`, `rule`, `ink`). Nenhum hex, `rgb()` ou cor da paleta do Tailwind num componente. Cor nova é token novo, definido no claro e no escuro em `globals.css`. Onde uma biblioteca exige hex (Monaco), o valor é lido dos tokens em tempo de execução, nunca copiado.

**The Guard Stripe Rule.** Listras amarelo-e-tinta existem só em tampas de segurança e nas estações do trilho que representam uma tampa. Listra vermelha é exclusiva da tampa das Soluções. O amarelo sólido é sinal momentâneo (seleção, acendimento), nunca fundo de superfície nem cor de marca.

**The Annunciator Rule.** Verde e âmbar significam resultado de teste. Uma lente sempre traz ícone e texto em caixa alta condensada ("Passou", "Falhou", "Erro", "Tempo", "Não rodou", "Aguardando"); a cor nunca fala sozinha. Erro e tempo esgotado são resultados, então usam a lente âmbar com ícone e texto próprios; "Não rodou" e "Rodando" são neutros.

## Typography

**Display Font:** Barlow Condensed (com Barlow, ui-sans-serif)
**Body Font:** Barlow (com ui-sans-serif, system-ui)
**Label/Mono Font:** JetBrains Mono (com ui-monospace), para dados, tempo e código

**Character:** A Barlow Condensed em caixa alta espaçada é a voz de placa de painel e de cabeçalho de checklist; a Barlow lê como manual bem impresso; a JetBrains Mono tabular dá a coluna de respostas e os instrumentos.

### Hierarchy

- **Display** (Barlow Condensed 600, 2.5rem, entrelinha 1, -0.01em): título do problema no topo do cartão e título das páginas (Trilhas, trilha, Revisão).
- **Wordmark** (Barlow Condensed 700, 0.9375rem, caixa alta, 0.16em): "DSA Dojo" na faixa do topo.
- **Title** (Barlow Condensed 600, 0.9375rem, caixa alta, 0.06em): nome de cada linha do checklist e títulos de seção ("Seu código").
- **Step number** (Barlow Condensed 600, 1.125rem, tabular, `tone-5`): a coluna de números do checklist (0, 1–7, S) e da lista de problemas.
- **Command** (Barlow Condensed 600, 0.875rem, caixa alta, 0.08em): botões, segmentos TS/PY, abas e a placa da tampa (0.8125rem, 0.1em).
- **Label** (Barlow Condensed 600, 0.75rem, caixa alta, 0.12em): lentes de anunciador, "Casos de teste"; o mobiliário do cartão usa 0.6875rem. **Label sm** (0.625rem, 0.14em) só nos rótulos de instrumento (TEMPO, AJUDA, ESTADO).
- **Body** (Barlow 400, 1rem, entrelinha 1.6, `tone-7`): prosa do enunciado e dos passos; parágrafos separados por 0.85em; negrito 600 em `tone-8`; listas com marcador quadrado. Subtítulos dentro da prosa usam a voz de Title em 0.875rem, 0.08em.
- **Body sm** (Barlow, 0.875rem) e dica (0.75rem, `tone-6`): navegação, avisos, texto sob as tampas.
- **Data** (JetBrains Mono, 0.75rem, tabular): estado e hora de cada linha, valores dos casos, console; instrumentos em 0.875rem.
- **Code** (JetBrains Mono, 0.8125rem, entrelinha 1.55): blocos de código; o editor usa 14px sobre 22px.

### Named Rules

**The Condensed Caps Rule.** Rótulos, comandos, títulos de linha e lentes são Barlow Condensed 600 em caixa alta com espaçamento positivo (0.06em a 0.16em). Prosa nunca vai em caixa alta.

**The Tabular Answer Rule.** Todo número que se compara com outro (tempo, contagem de passos, números de linha) usa algarismos tabulares; tempo e dados ficam em JetBrains Mono.

## Layout

O desktop (a partir de 64rem) é uma grade de duas colunas sob uma faixa fixa de 56px: à esquerda, a coluna do cartão (`minmax(27rem, 33rem)`) precedida pelo trilho de passos de 52px; à direita, a bancada (cabeçalho de 44px, editor na altura útil, painel de testes embaixo). A tela ocupa `100dvh` e só a coluna do cartão rola; a faixa do topo e o trilho ficam presos.

Abaixo de 64rem não há editor nem trilho: o cartão vira uma coluna única de até 44rem centralizada, seguido de "Seu código" em leitura. A navegação de localização na faixa aparece a partir de 48rem.

Ritmo: margens laterais de 20px (24px a partir de 40rem). Cada linha do checklist é uma grade `2.25rem | 1fr | auto` (número, nome com pontilhado, resposta); o conteúdo aberto recua 60px (68px a partir de 40rem) para alinhar com a coluna do nome. Linhas com 14px em cima e 12px embaixo. A lista de problemas usa a mesma grade de linha.

### Named Rules

**The Hairline Grid Rule.** Toda divisão é um fio de 1px em `rule`. Células lado a lado usam `gap: 1px` sobre fundo `tone-3`, não bordas duplicadas. O único fio em `ink` marca a tampa presa no pé da coluna.

**The Fixed Furniture Rule.** Padrão, dificuldade e número de passos ficam numa tabela de três células logo abaixo do título do cartão, sempre no mesmo lugar, e não na faixa do topo.

**The Leader Rule.** Toda linha de checklist liga o nome à resposta com o pontilhado (pontos de 1px em `tone-4`, a cada 6px). A resposta à direita é dado, em mono.

## Elevation & Depth

O sistema é plano: nenhuma `box-shadow`. A profundidade vem de camadas presas (a faixa do topo e a tampa do próximo passo, presa no pé da coluna) separadas por fios, e de tons de papel (`tone-1` para superfícies de apoio como o painel de testes e os blocos de código). O único movimento em profundidade é a tampa subindo: um giro em perspectiva de 600px até -82° em X, em 260ms com `--ease-lift`.

### Named Rules

**The No-Shadow Rule.** Separação é fio ou tom de papel, nunca sombra.

## Shapes

Raio zero em tudo (`--radius-*: initial`): botões, lentes, tampas, estações, blocos de código, foco. Os únicos padrões gráficos são as listras a -45° em faixas de 10px, o pontilhado do checklist e as bordas tracejadas (`tone-4`) que significam "travado, ainda indisponível". O anel de foco é um contorno de 2px em `ink` com afastamento de 2px.

## Components

### Buttons

Comandos de painel: retangulares, condensados, em caixa alta.

- **Shape:** raio zero; altura de 36px; ícone lucide de 14px com traço 2 antes do texto.
- **Comando com contorno** (Rodar): borda de 1px `tone-3`, texto `ink`, hover `tone-1`.
- **Comando sólido** (Submeter, a ação principal): fundo `ink`, texto `paper`, hover `tone-7`.
- **Atalhos no `title`:** Rodar é Ctrl/Cmd+Enter e Submeter é Ctrl/Cmd+Shift+Enter, dentro e fora do editor (no Monaco eles substituem o "inserir linha abaixo").
- **Executando:** o comando que roda troca o ícone pelo `LoaderCircle` girando (traço 1.75) e o rótulo por "Rodando…" ("Carregando Python…" na primeira execução em Python), com `aria-busy`. Os dois comandos ficam `aria-disabled` (o outro com opacidade 60%) e ignoram cliques e atalhos até terminar: uma execução por vez.
- **Desabilitado:** `aria-disabled`, cursor `not-allowed`; continua focável, e o `title` diz o atalho.
- **Segmentos** (TS/PY na bancada): células de altura cheia separadas por fio; ativo em `ink` com texto `paper`; inativo `tone-6`, hover em `tone-1`/`ink`. Foco visível herdado do rádio por `has-[:focus-visible]`.
- **Abas** (linguagem da solução; "Casos de teste" e "Histórico (n)" no painel da bancada): sublinhado de 2px em `ink` no ativo; inativo `tone-5`. No painel, as abas usam `label` e se movem com as setas, Home e End; depois de Rodar ou Submeter, o painel volta para os Casos.

### Tampa de segurança (signature)

A tampa listrada sobre cada passo fechado.

- **Forma:** faixa de 48px, largura total da coluna, listras `guard`/`guard-ink`; placa central em `paper` com borda `guard-ink` e o rótulo "Segure para abrir" em `command`.
- **Segurar:** mouse, toque longo ou Espaço/Enter mantidos por 700ms (1500ms nas Soluções, tampa `guard-stripes-heavy`). Enquanto segura, uma varredura em `ink` cruza a placa da esquerda para a direita (`guard-arm`, linear, pela duração do segurar) com o rótulo invertido em `paper`. Soltar antes cancela sem efeito.
- **Abrir:** a tampa gira para trás (`guard-lift`, 260ms); o conteúdo entra com `reveal` (320ms, 4px para baixo). Com `prefers-reduced-motion`, a animação some, o segurar continua.
- **Dica:** uma linha em 0.75rem `tone-6` sob a tampa ("Abrir um passo conta como ajuda usada.").
- **Travado:** no lugar da tampa, caixa de 44px com borda tracejada `tone-4`, ícone de cadeado e o motivo.
- **Presa no pé:** quando a linha do próximo passo sai da tela, a mesma tampa fica presa no pé da coluna, com fio superior em `ink`.

### Anunciador

- **Forma:** lente retangular de 36px de altura e no mínimo 7.5rem, borda de 1px, raio zero.
- **Estados:** em espera (`tone-1`, borda `rule`, texto `tone-6`, ícone de traço), rodando (neutra, `LoaderCircle` girando com traço 1.75), passou (`pass-lens`/`pass`, ícone de check), falhou (`fail-lens`/`fail`, ícone de X), erro (lente âmbar, `TriangleAlert`), tempo (lente âmbar, `Timer`) e não rodou (neutra, `Ban`). Ícone de 14px com traço 2.5 e texto em `label`.
- **No card do caso:** abaixo do esperado, a linha "obtido" em `fail` (só quando falhou) ou "erro" com a mensagem e "(linha N)" (erro e tempo).
- **Placar dos ocultos** (só depois de Submeter): uma faixa em `paper` com "Ocultos", "6/7 passaram" em mono e a lente geral; abaixo, "Oculto 3 · Falhou" para cada um que não passou. Dos ocultos nunca aparecem entrada, esperado, obtido, mensagem de erro nem console.

### Linha de tentativa (Histórico)

Uma linha de checklist por submissão, da mais recente para a mais antiga, sobre `paper`, separadas por fio. Da esquerda para a direita: o chevron de disclosure (gira 90° ao abrir, `aria-expanded`), o número ("#3") em `label` `tone-5`, e em mono 0.75rem tabular a data e a hora ("09/12 15:01", `tone-8`), o tempo desde o início ("10:15", `tone-6`), a linguagem em `label` `ink`, o placar ("9/10 passaram" ou "erro de compilação") e a ajuda usada ("2/7 passos", com "+ solução" em `guard-heavy`); a lente fica à direita (Passou, Falhou, Erro ou Tempo). Aberta, mostra o código da tentativa num bloco `tone-1` com fio, só para leitura e com rolagem a partir de 16rem, e o comando com contorno "Segure para carregar no editor" (700 ms, a varredura em tinta do "restaurar"), que troca para a linguagem da tentativa e substitui o código dela. Sem tentativas, o painel diz como gravar a primeira.

### Instrumento Estado e selo de resolvido

O terceiro instrumento da faixa do topo, depois de TEMPO e AJUDA: "–" antes da primeira submissão, "n tentativas" depois e, a partir do primeiro Submeter com tudo passando, um check de 14px (traço 2.5) com "Resolvido" em `label` `pass`. Acende uma vez, como AJUDA, quando o problema é resolvido. Na página inicial, cada problema mostra o mesmo selo (check e "Resolvido" em `pass`) ou "Tentado" (`CircleDashed`, `tone-6`), lido do navegador depois da hidratação; sem progresso, nada aparece.

### Trilhas

- **Página inicial:** uma seção por trilha, na ordem de estudo. O nome (Barlow Condensed 600, 1.5rem, link para a trilha) se liga pelo pontilhado ao progresso ("1/5 resolvidos", mono 0.75rem `tone-6`; até o progresso carregar, só "5 problemas"), e os problemas vêm logo abaixo como linhas de checklist, numerados pela posição na trilha.
- **Em preparação:** a trilha sem lição nem problemas fica em `tone-6`, sem link, com "Em preparação" como resposta.
- **Tela da trilha** (`/tracks/[pattern]`): coluna única de até 48rem com a volta para as trilhas, o nome em Display, o progresso e o atalho "Ir para os problemas" (só quando há lição); depois as seções "Lição" (MDX na prosa do cartão) e "Problemas", com títulos em Title.

### Console

Embaixo do painel de testes, em mono 0.75rem `tone-6`, com `role="log"`. A primeira linha (em `ink`, seminegrito) é o cabeçalho da execução: "Submeter · Python · 9/10 passaram · 28 ms". Depois vêm os logs do topo do módulo e os de cada caso visível, prefixados com "caso N ›" em `tone-5`. Linhas de erro levam o rótulo "ERRO" em `label` `tone-8`, sem depender de cor. Antes da primeira execução, o console explica Rodar, Submeter e os atalhos. Um parágrafo `sr-only` com `aria-live="polite"` anuncia o resumo ("Rodar: 3 de 3 casos passaram.").

### Cards / Containers

- **Corner Style:** raio zero.
- **Background:** `paper`; superfícies de apoio em `tone-1`.
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).
- **Border:** fio de 1px `rule`.
- **Internal Padding:** células de caso de teste com 16px × 12px; mobiliário com 12px × 8px; blocos de código com 14px.

### Navigation

- **Faixa do topo** (56px, presa): wordmark, localização (padrão › título em `body-sm`, título atual em `ink` 500), instrumentos e comandos, cada grupo separado por fio vertical.
- **Instrumento:** rótulo `label-sm` em `tone-5` sobre valor mono tabular em `ink`. AJUDA mostra os passos abertos ("3/7"), o "+ solução" e, com login, as dicas do tutor ("· 2 dicas", `tone-6`). Quando o valor de AJUDA muda (passo, solução ou dica), a célula acende em `guard` e apaga para `paper` em 1100ms (`acknowledge`), só com movimento permitido.
- **Trilho de passos** (só desktop): estações de 28px sobre um fio vertical; aberta em `ink`, próxima com `guard-stripes` e número numa plaquinha `paper`, travada tracejada, S com listra vermelha (aberta em `guard-heavy`). Cada estação tem `title` e `aria-label` com nome e estado; o hover cresce 10%.

### Gaveta do tutor

Painel lateral **não modal**: o cartão e a bancada continuam usáveis com ela aberta.

- **Abrir:** Ctrl/Cmd+I (dentro e fora do editor) ou a célula "Tutor" da faixa do topo (ícone `MessageCircleQuestionMark`, `aria-expanded`), que fica em `ink` com a gaveta aberta. Esc ou o X do cabeçalho fecham, e o foco volta para onde estava.
- **Lugar:** a partir de 80rem, uma terceira coluna de 24rem depois da bancada, com fio à esquerda; entre 64rem e 80rem, a mesma coluna fica por cima da bancada, presa à direita; no celular, ocupa a tela abaixo da faixa.
- **Cabeçalho** de 44px como o da bancada: "Tutor" em `title` e o fechar só com ícone.
- **Conversa:** cada mensagem com o rótulo "Você" ou "Tutor" em `label` `tone-5`. A pergunta vai num bloco `tone-1` com fio; a resposta, na prosa do cartão (`prose-card`), com o Markdown mínimo (parágrafos, listas, `código`, **negrito** e blocos ```). A resposta cresce em streaming; antes do primeiro pedaço, o estado de espera "O tutor está pensando…". Só a resposta pronta é anunciada ao leitor de tela.
- **Pergunta:** campo de 3 linhas, Enter envia e Shift+Enter quebra a linha; comando sólido "Perguntar" (spinner e "Respondendo…" enquanto responde). Embaixo, a dica "Cada pergunta conta como ajuda usada.".
- **Estados:** sem login, um texto e o comando "Entrar"; sem a chave do provedor, "Tutor indisponível"; no limite de uso, quando tentar de novo; falha no meio do stream, a mensagem da API. Todos num aviso neutro (`tone-1`, fio, ícone `CircleAlert`), nunca em verde ou âmbar, que são de teste. Sem resposta, a pergunta volta para o campo.

### Estado de espera

Toda espera mostra o spinner `LoaderCircle` de 16px girando, com traço 1.75, ao lado de um texto em `body-sm` `tone-6` terminado em reticências ("Carregando o editor…"), numa região `aria-live="polite"`.

### Ícones

Biblioteca única: **lucide-react**. Traço 1.75 nos glifos de interface (cadeado, restaurar, olho, monitor, spinner, console); 2 nos chevrons e nos ícones de comando; 2.5 nos ícones de status das lentes. Tamanhos de 14px a 16px, sempre com `aria-hidden` quando há texto ao lado.

### Named Rules

**The Hold-to-Confirm Rule.** Ação que custa ajuda ou apaga trabalho se confirma segurando (700ms; 1500ms para a solução), com a varredura em `ink` mostrando o progresso. Nunca um diálogo de confirmação. Restaurar o código usa o mesmo gesto.

**The Labeled Control Rule.** Botão sem texto visível tem `aria-label`; atalho de teclado aparece no `title` e tem alternativa clicável.

## Do's and Don'ts

### Do:

- **Do** tirar todo neutro da escala `tone-0` a `tone-8` e criar token novo, no claro e no escuro, para qualquer cor nova.
- **Do** manter raio zero e separar tudo com fios de 1px em `rule`.
- **Do** escrever rótulos, comandos e títulos de linha em Barlow Condensed 600 caixa alta espaçada, e tempo e dados em JetBrains Mono tabular.
- **Do** montar novas listas de itens sequenciais (lições, trilhas) como linhas de checklist: número em `tone-5`, nome, pontilhado e resposta à direita.
- **Do** usar segurar-para-confirmar (700ms) com a varredura em `ink` para ações que custam ajuda ou apagam trabalho.
- **Do** mostrar resultado de teste como lente com ícone e texto ("Passou", "Falhou").
- **Do** mostrar toda espera com o spinner `LoaderCircle` e um texto que diz o que está carregando.
- **Do** usar só ícones lucide-react, traço 1.75 por padrão.

### Don't:

- **Don't** usar listras amarelo-e-tinta fora de tampas de segurança, nem listra vermelha fora das Soluções.
- **Don't** usar amarelo como fundo de superfície, destaque de marca ou cor de botão.
- **Don't** usar verde e âmbar para algo que não seja resultado de teste.
- **Don't** usar sombra, raio, gradiente decorativo ou cor solta do Tailwind.
- **Don't** usar emoji nem uma segunda biblioteca de ícones.
- **Don't** colocar prosa em caixa alta nem rótulos em Barlow comum.
- **Don't** pedir confirmação com diálogo onde cabe o gesto de segurar.
