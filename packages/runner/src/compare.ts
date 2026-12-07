import type { CompareMode } from "./types";

const FLOAT_EPSILON = 1e-6;

function deepEqual(a: unknown, b: unknown, mode: CompareMode): boolean {
  if (mode === "float" && typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) <= FLOAT_EPSILON;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i], mode));
  }
  if (a !== null && b !== null && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    return (
      deepEqual(ka, kb, "exact") &&
      ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], mode))
    );
  }
  return Object.is(a, b);
}

/** Ordena recursivamente (pela forma serializada) para comparar sem ordem. */
function canonical(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value
    .map(canonical)
    .sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
}

export function compare(got: unknown, expected: unknown, mode: CompareMode): boolean {
  if (mode === "unordered") return deepEqual(canonical(got), canonical(expected), "exact");
  return deepEqual(got, expected, mode);
}
