'use server';

import { loadSolutions } from '@/lib/content';

// A solução só sai do servidor quando o usuário abre a tampa de Soluções.
export async function getSolutions(slug: string) {
  return loadSolutions(slug);
}
