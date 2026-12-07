export type Lang = "ts" | "py";

/** Como comparar o retorno do usuário com o esperado. */
export type CompareMode = "exact" | "unordered" | "float";

export interface TestCase {
  /** Argumentos posicionais da função, em JSON. */
  input: unknown[];
  expected: unknown;
  /** Casos ocultos só rodam em "Submeter". */
  hidden?: boolean;
}
