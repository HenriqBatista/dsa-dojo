# Runner (packages/runner)

Executa o código do usuário **no navegador**, nunca na API (ADR 0002). As regras gerais estão no
`AGENTS.md` da raiz.

## Organização

```
src/types.ts          contrato: RunRequest, RunResult, CaseResult, RunError, LogLine, DiffEntry
src/compare.ts        comparadores exact, unordered e float
src/diff.ts           onde o obtido diverge do esperado (caminhos como [1][0] ou .a)
src/judge.ts          judgeCase(): compara e monta o CaseResult (igual nas duas linguagens)
src/result.ts         collectCases(): marca timeout/skipped nos casos que não voltaram
src/index.ts          run(): escolhe o runner pelo lang
src/helpers/nodes.ts  ListNode, TreeNode e a conversão array ⇄ nó (decodeArgs, encodeResult)
src/helpers/declarations.ts  HELPERS_TS_DECLARATIONS: os tipos das classes, para o Monaco
src/py/helpers.ts     HELPERS_PY: o mesmo em Python (string), usado pelo harness e pelo validate-content
src/ts/transpile.ts   TS → JS com sucrase (preserva as linhas)
src/ts/execute.ts     carrega o módulo, captura o console e roda os casos (núcleo puro)
src/ts/worker.ts      Web Worker que transpila e executa; um postMessage por caso
src/ts/run-ts.ts      runTs(): cria o Worker, aplica o timeout e monta o RunResult
src/py/harness.ts     harness em Python (string): load() e run_case() devolvem JSON
src/py/engine.ts      interpreta as respostas do harness e julga os casos
src/py/run-python.ts  runPython() / preloadPython() / disposePython(): Worker aquecido e fila
static/py-worker.mjs  Worker de Python (JS puro, fora do bundle), servido em /pyodide/worker.mjs
scripts/copy-pyodide.mjs  copia o Pyodide e o Worker para apps/web/public/pyodide (predev/prebuild)
```

## TypeScript

1. A tela chama `run(request)` (que escolhe `runTs` ou `runPython`) com o código, o `functionName`
   da linguagem, os casos e o modo de comparação do `meta.json`.
2. Cada execução cria um **Worker novo**, para que o estado global de uma execução não vaze para a
   próxima.
3. O Worker transpila, avalia o módulo com `new Function` (sem `require`: imports não são suportados)
   e roda os casos em ordem. A entrada é clonada a cada caso, e o resultado de cada caso volta assim
   que fica pronto.
4. **Timeout de 3 s** (`DEFAULT_TIMEOUT_MS`) para a execução inteira. Quando estoura, a página chama
   `worker.terminate()`: os casos prontos ficam com o resultado, o caso corrente vira `timeout` e os
   seguintes, `skipped`.
5. `runTs` nunca rejeita a Promise. Qualquer falha vira um `RunResult` com `status` e `error`.

## Python (Pyodide)

1. O Pyodide é **servido pelo próprio app**, em `/pyodide/`. O `predev`/`prebuild` do web roda
   `scripts/copy-pyodide.mjs`, que copia o runtime do pacote `pyodide` e o Worker para
   `apps/web/public/pyodide/`, uma pasta fora do git.
2. O Worker de Python é o arquivo estático `static/py-worker.mjs`, criado como **module Worker**. Há
   dois motivos: o Pyodide não roda em Worker clássico, e o Next empacota os Workers dele como
   clássicos. Por isso esse arquivo não importa nada do runner. Ele recebe o harness na mensagem
   `load` e devolve as respostas cruas, que `engine.ts` interpreta e julga.
3. Carregar o Pyodide leva segundos, por isso o Worker **fica vivo entre as execuções**. Cada execução
   roda o código num namespace novo, e as execuções entram numa fila, uma por vez. `preloadPython()`
   aquece o Worker antes da primeira execução.
4. O timeout de 3 s começa **depois** que o Python está pronto. O carregamento tem um limite próprio, de
   60 s. No timeout (ou num erro), o Worker é encerrado, e a próxima execução carrega outro.

## ListNode e TreeNode

O `RunRequest.io` (vindo do `meta.io`, ADR 0013) diz quais argumentos e qual retorno converter. Antes
de cada caso, os arrays viram nós novos; depois, o retorno volta a array, e a comparação e o diff
seguem iguais. As classes chegam ao código do usuário sem import: no TS, como parâmetros do
`new Function` (o código roda numa função interna e pode declarar a própria `class ListNode`); no
Python, no namespace do `load`, que recria as classes a cada execução. Um retorno com ciclo vira
`status: 'error'`, e um `undefined` (função sem `return`) não vira `[]`.
Mudou o formato? Mude `nodes.ts` e `py/helpers.ts` juntos, com testes nas duas linguagens.

O runner devolve todos os casos, com `hidden` marcado. Quem decide o que mostrar dos casos ocultos
é a tela.

## Regras

- O código do usuário roda **só dentro do Worker**. Nunca chame `execute.ts` na thread principal da
  página.
- `RunError.line` é a linha do editor. O deslocamento do wrapper do `new Function` é medido em tempo de
  execução, e não fica fixo no código.
- O runner de Python segue o **mesmo contrato** de `types.ts`, e a comparação é sempre a do `judgeCase`.
- Os testes do Python usam o Pyodide real em Node (do `node_modules`, sem rede), com o `indexURL`
  explícito.
- Os testes rodam em Node, sem Worker real: use um Worker falso que implemente `WorkerLike`.
