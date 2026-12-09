import { transform } from 'sucrase';
import type { RunError } from '../types';

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

export type TranspileResult = { ok: true; code: string } | { ok: false; error: RunError };

function hasLoc(e: unknown): e is { loc: { line: number } } {
  if (typeof e !== 'object' || e === null || !('loc' in e)) return false;
  const loc = e.loc;
  return typeof loc === 'object' && loc !== null && 'line' in loc && typeof loc.line === 'number';
}

/**
 * Transpila o TS do usuário para JS executável com `exports`. O sucrase preserva as linhas,
 * então a linha de um erro em tempo de execução é a mesma do editor.
 */
export function transpileTs(source: string, functionName: string): TranspileResult {
  if (!IDENTIFIER.test(functionName)) {
    return { ok: false, error: { message: `Nome de função inválido: ${functionName}` } };
  }
  try {
    const { code } = transform(source, { transforms: ['typescript', 'imports'] });
    // Exporta a função mesmo que o usuário tenha tirado o `export` da assinatura.
    const exportFallback = `\n;if (typeof ${functionName} === 'function' && exports.${functionName} === undefined) exports.${functionName} = ${functionName};`;
    return { ok: true, code: code + exportFallback };
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    const message = `Erro de sintaxe: ${raw.replace(/\s*\(\d+:\d+\)$/, '')}`;
    return { ok: false, error: hasLoc(e) ? { message, line: e.loc.line } : { message } };
  }
}
