'use server';

import { loadAllTests, loadSolutions } from '@/lib/content';

// A solução só sai do servidor quando o usuário abre a tampa de Soluções.
export async function getSolutions(slug: string) {
  return loadSolutions(slug);
}

// Os casos ocultos só chegam ao cliente no Submeter (ADR 0002); a tela não mostra a entrada deles.
export async function getAllTests(slug: string) {
  return loadAllTests(slug);
}
