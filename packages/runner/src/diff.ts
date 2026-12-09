import { compare } from './compare';
import type { CompareMode, DiffEntry } from './types';

const MAX_ENTRIES = 10;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function walk(expected: unknown, got: unknown, mode: CompareMode, path: string, out: DiffEntry[]): void {
  if (out.length >= MAX_ENTRIES || compare(got, expected, mode)) return;

  if (Array.isArray(expected) && Array.isArray(got) && expected.length === got.length) {
    expected.forEach((item, i) => {
      walk(item, got[i], mode, `${path}[${i}]`, out);
    });
    return;
  }
  if (isRecord(expected) && isRecord(got)) {
    const keys = Object.keys(expected).sort();
    const sameKeys = keys.join() === Object.keys(got).sort().join();
    if (sameKeys) {
      for (const k of keys) walk(expected[k], got[k], mode, `${path}.${k}`, out);
      return;
    }
  }
  out.push({ path, expected, got });
}

/**
 * Onde o obtido diverge do esperado, descendo em arrays de mesmo tamanho e objetos de mesmas chaves.
 * No modo `unordered` a ordem não importa, então a divergência é reportada na raiz.
 */
export function diffValues(expected: unknown, got: unknown, mode: CompareMode): DiffEntry[] {
  if (mode === 'unordered') return compare(got, expected, mode) ? [] : [{ path: '', expected, got }];
  const out: DiffEntry[] = [];
  walk(expected, got, mode, '', out);
  return out;
}
