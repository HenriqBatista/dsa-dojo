export function topKFrequent(nums: number[], k: number): number[] {
  // Primeira etapa: quantas vezes cada valor aparece, em uma passada.
  const counts = new Map<number, number>();
  for (const value of nums) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  // Segunda etapa: a pergunta invertida, "quais valores aparecem c vezes?".
  // A contagem vai de 1 a n, então ela mesma serve de índice e dispensa ordenar.
  // São n + 1 posições para que o índice n exista (todos os elementos iguais).
  // Array.from cria uma lista nova por balde; fill([]) repetiria a mesma em todos.
  const buckets = Array.from({ length: nums.length + 1 }, (): number[] => []);
  for (const [value, count] of counts) {
    // Cada balde é uma lista porque valores diferentes podem empatar.
    buckets[count].push(value);
  }

  // Terceira etapa: da maior contagem para a menor, até completar k.
  const result: number[] = [];
  for (let count = buckets.length - 1; count > 0 && result.length < k; count--) {
    // O enunciado garante que não há empate no corte: o balde entra inteiro.
    result.push(...buckets[count]);
  }

  return result;
}
