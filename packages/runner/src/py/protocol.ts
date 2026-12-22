// Protocolo entre a página e o Worker de Python (static/py-worker.mjs). O Worker não conhece os
// tipos do runner: recebe o harness e o código, e devolve as respostas cruas do harness (JSON).

/**
 * Mensagens da página para o Worker. `indexURL` é absoluto e termina em `/`. `io` é o `IoSpec`
 * em JSON (`"null"` quando não há conversão), repassado ao `load` do harness.
 */
export type ToPyWorker =
  | { type: 'load'; indexURL: string; harness: string }
  | { type: 'run'; id: number; code: string; functionName: string; io: string; inputs: string[] };

/** Mensagens do Worker para a página. `raw` é o JSON devolvido pelo harness. */
export type FromPyWorker =
  | { type: 'ready' }
  | { type: 'load-error'; message: string }
  | { type: 'loaded'; id: number; raw: string }
  | { type: 'case'; id: number; index: number; raw: string }
  | { type: 'done'; id: number }
  | { type: 'fatal'; id: number; message: string };
