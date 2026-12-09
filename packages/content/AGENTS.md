# Conteúdo (packages/content)

Trilhas e problemas do DSA Dojo. É o coração do projeto: o objetivo é ensinar o **raciocínio**, e
não só mostrar a resposta. As regras gerais (enunciados originais, idioma) estão no `AGENTS.md` da raiz.

## Organização

```
tracks/<pattern>/lesson.mdx          lição teórica do padrão
problems/<slug>/
  meta.json                          slug, title, pattern, difficulty, functionName, signature, compare, helpers, order
  statement.mdx                      enunciado, exemplos e restrições
  reasoning.mdx                      raciocínio guiado em passos <Step>
  tests.json                         casos [{ input: [...args], expected, hidden? }]
  starter.ts / starter.py            assinatura vazia que aparece no editor
  solution.ts / solution.py          solução de referência comentada
src/schema.ts                        schemas Zod (fonte única do formato)
src/validate.ts                      pnpm validate-content
```

O `slug` é o nome da pasta, em inglês e `kebab-case` (`two-sum`). Padrões válidos: `patternSlugs`
em `src/schema.ts`. Para criar um padrão novo, acrescente-o lá.

## Como escrever um problema

1. **Enunciado (`statement.mdx`) original**: história curta ou descrição direta, 2 ou 3 exemplos com
   explicação e as restrições (tamanho da entrada e faixas de valores, porque elas indicam a
   complexidade esperada).
2. **Raciocínio guiado (`reasoning.mdx`)**, sempre nesta ordem de passos `<Step title="...">`:
   1. **Entender o problema**: reformular com outras palavras e listar o que entra e o que sai.
   2. **Exemplos e casos de borda**: resolver um exemplo à mão e listar as bordas (vazio, um
      elemento, repetidos, negativos).
   3. **Força bruta**: a primeira solução que funciona, com a complexidade dela.
   4. **Gargalo**: o trabalho que a força bruta repete.
   5. **Ideia-chave**: a observação que elimina o gargalo, ligada ao padrão da trilha. É o passo mais
      importante, e deve terminar com uma pergunta que leve o leitor a concluir sozinho.
   6. **Otimização**: o algoritmo em pseudocódigo ou passos numerados, **sem código final**.
   7. **Complexidade**: tempo e espaço, com o porquê.

   O texto ensina a pensar: frases curtas, perguntas que o leitor responde antes de abrir o próximo
   passo e nenhuma solução pronta antes da aba Soluções.
3. **Testes (`tests.json`)**: no mínimo 8 casos. Pelo menos 3 visíveis (os exemplos do enunciado) e o
   resto ocultos, cobrindo as bordas listadas no passo 2 e uma entrada no limite das restrições.
4. **Starters**: só a assinatura, com os mesmos nomes e tipos de `meta.json` (`functionName.ts` em
   camelCase e `functionName.py` em snake_case).
5. **Soluções**: a versão otimizada, comentada em português, explicando **por que** cada parte
   existe. Precisam passar em todos os casos.
6. Rode `pnpm validate-content` antes de abrir o PR. Ele executa as duas soluções contra todos os
   casos; para o Python, usa `python` (Windows) ou `python3`, ou o que estiver na variável `PYTHON`.

## Comparação de resultados

`compare` em `meta.json`: `exact` (padrão), `unordered` (a ordem dos itens não importa, em qualquer
nível) ou `float` (tolerância de 1e-6). Problemas com lista ligada ou árvore declaram `helpers`
(`ListNode`, `TreeNode`), e os testes usam a forma serializada em array.
