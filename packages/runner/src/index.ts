import { type RunPythonOptions, runPython } from './py/run-python';
import { type RunTsOptions, runTs } from './ts/run-ts';
import type { RunRequest, RunResult } from './types';

export { compare } from './compare';
export { diffValues } from './diff';
export { HELPERS_TS_DECLARATIONS } from './helpers/declarations';
export { decodeArgs, encodeResult, fromList, fromTree, ListNode, TreeNode, toList, toTree } from './helpers/nodes';
export { HELPERS_PY } from './py/helpers';
export {
  disposePython,
  PY_DEFAULT_TIMEOUT_MS,
  PY_LOAD_TIMEOUT_MS,
  PYODIDE_INDEX_URL,
  type PyWorkerLike,
  preloadPython,
  type RunPythonOptions,
  runPython,
} from './py/run-python';
export { DEFAULT_TIMEOUT_MS, type RunTsOptions, runTs, type WorkerLike } from './ts/run-ts';
export * from './types';

/** Roda a solução na linguagem do pedido. As opções de cada linguagem vão em `ts` e `py`. */
export function run(
  request: RunRequest,
  options: { ts?: RunTsOptions; py?: RunPythonOptions } = {},
): Promise<RunResult> {
  return request.lang === 'py' ? runPython(request, options.py) : runTs(request, options.ts);
}
