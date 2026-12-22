# 0013. Helpers de lista ligada e árvore com o campo `io`

- **Status:** aceita
- **Data:** 2026-12-22

## Contexto

Os problemas de lista ligada e árvore recebem e devolvem `ListNode`/`TreeNode`, mas os testes
(`tests.json`) só guardam JSON. O `meta.json` já tinha `helpers`, que diz quais classes existem, mas
não quais argumentos e qual retorno são nós. Em `removeNth(head, n)`, por exemplo, só o `head` e o
retorno são lista; o `n` é número.

## Decisão

- Campo opcional `io` no `meta.json`: `{ "params": ["ListNode", null], "returns": "ListNode" }`,
  na ordem do `input`, com `null` para JSON puro. O schema exige que todo tipo de `io` esteja em
  `helpers`, e o `validate-content` confere que `params` tem o tamanho do `input` de cada caso.
- Forma serializada: lista `[1, 2, 3]` ⇄ `1 → 2 → 3`; árvore em level-order com `null` nos buracos
  (`[3, 9, 20, null, null, 15, 7]`), sem os `null` do fim na saída. Nas duas, `[]` ⇄ `null`.
- O runner converte na entrada e na saída, nas duas linguagens (`packages/runner/src/helpers/nodes.ts`
  e `src/py/helpers.ts`). O `validate-content` usa o mesmo código: o codec de TS importado do runner
  e o `HELPERS_PY` mandado ao harness de Python.
- As classes entram no código do usuário **sem import**: no TS, como parâmetros do `new Function`
  (igual ao `console`); no Python, no namespace do módulo. O editor recebe as declarações
  (`HELPERS_TS_DECLARATIONS`) via `addExtraLib` quando o problema tem `helpers`.
- Um retorno com ciclo vira erro do caso, em vez de travar a serialização.

## Alternativas descartadas

- **Inferir pela `signature`**: menos um campo, mas depende de parsear a string da assinatura nas
  duas linguagens, o que é frágil.
- **Converter todo array quando há `helpers`**: quebra argumentos que são arrays de verdade.
- **Classes como globais no Worker**: funcionaria, mas o parâmetro do `new Function` deixa explícito
  o que o código do usuário recebe, como já é com o `console`.

## Consequências

- O formato de `io` só cobre um nó por argumento. `ListNode[]` (juntar k listas) e lista com ciclo na
  entrada (detectar ciclo com `pos`) vão precisar estender o tipo quando aparecerem.
- O Python dos helpers vive numa string TS; mudar o formato exige mexer nos dois codecs e nos testes
  das duas linguagens.
