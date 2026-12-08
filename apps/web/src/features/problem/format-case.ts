// Nomes dos parâmetros a partir da assinatura em TS: "twoSum(nums: number[], target: number): number[]".
export function paramNames(signature: string): string[] {
  const open = signature.indexOf('(');
  if (open === -1) return [];
  const names: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of signature.slice(open + 1)) {
    if (depth === 0 && char === ')') break;
    if ('<[({'.includes(char)) depth++;
    if ('>])}'.includes(char)) depth--;
    if (depth === 0 && char === ',') {
      names.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  names.push(current);
  return names.map((part) => part.split(':')[0]?.trim() ?? '').filter(Boolean);
}

export function formatValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(formatValue).join(', ')}]`;
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === null || value === undefined) return String(value);
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
