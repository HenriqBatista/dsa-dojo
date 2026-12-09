import type { CaseResult, LogLine, RunError, RunRequest } from '../types';

/** Mensagem da página para o Worker. */
export type ToWorker = RunRequest;

/** Mensagens do Worker para a página, uma por caso e uma final. */
export type FromWorker =
  | { type: 'case'; result: CaseResult }
  | { type: 'done'; logs: LogLine[] }
  | { type: 'compile-error'; error: RunError; logs: LogLine[] }
  | { type: 'fatal'; error: RunError };
