# Runner (packages/runner)

Executa o código do usuário **no navegador**, nunca na API (ADR 0002). As regras gerais estão no
`AGENTS.md` da raiz.

## Organização

```
src/types.ts          contrato: RunRequest, RunResult, CaseResult, RunError, LogLine, DiffEntry
src/compare.ts        comparadores exact, unordered e float
src/diff.ts           onde o obtido diverge do esperado (caminhos como [1][0] ou .a)
src/ts/transpile.ts   TS → JS com sucrase (preserva as linhas)
src/ts/execute.ts     carrega o módulo, captura o console e roda os casos (núcleo puro)
src/ts/worker.ts      Web Worker que transpila e executa; um postMessage por caso
src/ts/run-ts.ts      runTs(): cria o Worker, aplica o timeout e monta o RunResult
```

## Como funciona

1. A tela chama `runTs(request)` com o código, o `functionName` da linguagem, os casos e o modo de
   comparação do `meta.json`.
2. Cada execução cria um **Worker novo**, para que o estado global de uma execução não vaze para a
   próxima.
3. O Worker transpila, avalia o módulo com `new Function` (sem `require`: imports não são suportados)
   e roda os casos em ordem. A entrada é clonada a cada caso, e o resultado de cada caso volta assim
   que fica pronto.
4. **Timeout de 3 s** (`DEFAULT_TIMEOUT_MS`) para a execução inteira. Quando estoura, a página chama
   `worker.terminate()`: os casos prontos ficam com o resultado, o caso corrente vira `timeout` e os
   seguintes, `skipped`.
5. `runTs` nunca rejeita a Promise. Qualquer falha vira um `RunResult` com `status` e `error`.

O runner devolve todos os casos, com `hidden` marcado. Quem decide o que mostrar dos casos ocultos
é a tela.

## Regras

- O código do usuário roda **só dentro do Worker**. Nunca chame `execute.ts` na thread principal da
  página.
- `RunError.line` é a linha do editor. O deslocamento do wrapper do `new Function` é medido em tempo de
  execução, e não fica fixo no código.
- O runner de Python (Pyodide) segue o **mesmo contrato** de `types.ts`.
- Os testes rodam em Node, sem Worker real: use um Worker falso que implemente `WorkerLike`.
