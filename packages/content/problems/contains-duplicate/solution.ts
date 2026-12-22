export function containsDuplicate(nums: number[]): boolean {
  // Guarda os valores já vistos. Um Set basta, e não um Map: a pergunta é
  // só "já vi?", sem precisar saber onde nem quantas vezes.
  const seen = new Set<number>();

  for (const value of nums) {
    // Consultamos ANTES de guardar: na ordem contrária, todo valor
    // encontraria a si mesmo e a resposta seria sempre true.
    if (seen.has(value)) {
      // Uma repetição já decide a resposta: não é preciso ler o resto.
      return true;
    }

    seen.add(value);
  }

  // Lemos a lista inteira sem encontrar repetição.
  return false;
}
