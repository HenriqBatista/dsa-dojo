export function twoSum(nums: number[], target: number): number[] {
  // Guarda cada valor já visto e o índice onde ele apareceu.
  // Assim, "existe um par para este número?" vira uma consulta O(1)
  // em vez de uma nova varredura do array.
  const seen = new Map<number, number>();

  for (let i = 0; i < nums.length; i++) {
    // O valor que, somado a nums[i], fecha o alvo.
    const complement = target - nums[i];

    // Consultamos ANTES de inserir nums[i]: assim o mesmo elemento
    // nunca é usado duas vezes (o caso [3, 2, 4] com alvo 6).
    const j = seen.get(complement);
    if (j !== undefined) {
      // j veio de uma posição anterior, então j < i: a ordem pedida.
      return [j, i];
    }

    seen.set(nums[i], i);
  }

  // O enunciado garante uma resposta; nunca chegamos aqui.
  return [];
}
