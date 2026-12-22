export type Lang = 'ts' | 'py';

/** Como comparar o retorno do usuário com o esperado. */
export type CompareMode = 'exact' | 'unordered' | 'float';

/** Classes auxiliares que o código do usuário recebe prontas. */
export type HelperName = 'ListNode' | 'TreeNode';

/**
 * Quais argumentos e qual retorno são `ListNode`/`TreeNode`. Nos testes eles ficam serializados em
 * array; o runner converte na entrada e na saída. `null` = JSON puro, sem conversão.
 */
export interface IoSpec {
  params: (HelperName | null)[];
  returns: HelperName | null;
}

export interface TestCase {
  /** Argumentos posicionais da função, em JSON. */
  input: unknown[];
  expected: unknown;
  /** Casos ocultos só rodam em "Submeter". */
  hidden?: boolean;
}

/** O que a tela pede ao runner: rodar `functionName` do `code` contra `cases`. */
export interface RunRequest {
  lang: Lang;
  /** Código do usuário, como está no editor. */
  code: string;
  /** Nome da função na linguagem (`meta.functionName[lang]`). */
  functionName: string;
  cases: TestCase[];
  compare: CompareMode;
  /** Conversão de lista ligada e árvore (`meta.io`). Sem ele, nada é convertido. */
  io?: IoSpec;
}

/** Erro de compilação ou de execução. `line` é a linha no código do usuário (1-based). */
export interface RunError {
  message: string;
  line?: number;
}

export type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

/** Uma linha do console do usuário. */
export interface LogLine {
  level: LogLevel;
  text: string;
}

/** Uma divergência entre esperado e obtido. `path` é vazio na raiz (ex.: `[1]`, `[0][2]`, `.a`). */
export interface DiffEntry {
  path: string;
  expected: unknown;
  got: unknown;
}

/**
 * Resultado de um caso.
 * - `pass` / `fail`: a função retornou; `fail` traz o `diff`.
 * - `error`: a função lançou um erro.
 * - `timeout`: o caso estourou o tempo e o Worker foi encerrado.
 * - `skipped`: não chegou a rodar (um caso anterior estourou o tempo).
 */
export interface CaseResult {
  index: number;
  hidden: boolean;
  status: 'pass' | 'fail' | 'error' | 'timeout' | 'skipped';
  expected: unknown;
  got?: unknown;
  diff?: DiffEntry[];
  error?: RunError;
  /** Console capturado durante o caso. */
  logs: LogLine[];
  timeMs?: number;
}

/**
 * Resultado de uma execução.
 * - `ok`: todos os casos rodaram (cada um pode ter passado ou não).
 * - `compile-error`: o código não compila ou a função não existe; nenhum caso rodou.
 * - `timeout`: a execução estourou o tempo; os casos seguintes ficam `skipped`.
 * - `error`: falha inesperada no Worker ou no carregamento do código.
 */
export interface RunResult {
  status: 'ok' | 'compile-error' | 'timeout' | 'error';
  cases: CaseResult[];
  error?: RunError;
  /** Console do topo do módulo (fora da função). */
  logs: LogLine[];
  durationMs: number;
}
