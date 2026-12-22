/// <reference lib="webworker" />
// Worker que executa o TS do usuário. Um Worker novo por execução; a página o encerra no timeout.
import { executeCases, loadFunction } from './execute';
import type { FromWorker, ToWorker } from './protocol';
import { transpileTs } from './transpile';

const scope = self as unknown as DedicatedWorkerGlobalScope;
const send = (message: FromWorker) => scope.postMessage(message);

scope.onmessage = (event: MessageEvent<ToWorker>) => {
  const request = event.data;
  try {
    const compiled = transpileTs(request.code, request.functionName);
    if (!compiled.ok) {
      send({ type: 'compile-error', error: compiled.error, logs: [] });
      return;
    }
    const loaded = loadFunction(compiled.code, request.functionName);
    if (!loaded.ok) {
      send({ type: 'compile-error', error: loaded.error, logs: loaded.logs });
      return;
    }
    executeCases(
      loaded.fn,
      loaded.console,
      request.cases,
      request.compare,
      (result) => send({ type: 'case', result }),
      request.io,
    );
    send({ type: 'done', logs: loaded.logs });
  } catch (e) {
    send({ type: 'fatal', error: { message: e instanceof Error ? e.message : String(e) } });
  }
};
