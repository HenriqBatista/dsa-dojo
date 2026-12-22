export function isAnagram(s: string, t: string): boolean {
  // Tamanhos diferentes nunca formam um anagrama. Além de responder cedo,
  // isto garante que, se nenhuma letra faltar em t, também não sobra nenhuma.
  if (s.length !== t.length) return false;

  // Saldo de cada letra: s coloca na mesa, t tira.
  const balance = new Map<string, number>();

  for (const letter of s) {
    // Na primeira vez a letra ainda não está no mapa: o saldo parte de 0.
    balance.set(letter, (balance.get(letter) ?? 0) + 1);
  }

  for (const letter of t) {
    const available = balance.get(letter) ?? 0;
    // t precisa de uma letra que s não tem, ou que já foi toda usada.
    if (available === 0) return false;
    balance.set(letter, available - 1);
  }

  // Os tamanhos são iguais e nada faltou: todos os saldos terminaram em 0.
  return true;
}
