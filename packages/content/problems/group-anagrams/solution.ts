export function groupAnagrams(words: string[]): string[][] {
  // Chave canônica → palavras do grupo. A chave leva direto ao grupo certo,
  // sem comparar a palavra com cada grupo existente.
  const groups = new Map<string, string[]>();
  const firstCode = 'a'.charCodeAt(0);

  for (const word of words) {
    // A contagem das letras é igual para todos os anagramas e só para eles.
    const counts = new Array<number>(26).fill(0);
    for (let i = 0; i < word.length; i++) {
      counts[word.charCodeAt(i) - firstCode]++;
    }

    // O Map compara arrays por referência, então a chave precisa ser texto.
    // A vírgula evita que as contagens 1, 11 e 11, 1 virem a mesma chave.
    const key = counts.join(',');

    const group = groups.get(key);
    if (group) {
      group.push(word);
    } else {
      // Primeira palavra com essa contagem: ela abre o grupo.
      groups.set(key, [word]);
    }
  }

  // As chaves só serviram para agrupar; a resposta são as listas.
  return [...groups.values()];
}
