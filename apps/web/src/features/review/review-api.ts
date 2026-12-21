// Fila de revisão na API (só com login). As datas chegam em ISO e saem em epoch ms.

// Caminho relativo: o Vitest roda sem config e não conhece o alias `@/`.
import { apiFetch } from '../../lib/api';

export type ReviewItem = { problemSlug: string; dueAt: number };

/** Vencidas (da mais antiga) e as próximas (da mais perto), como a API ordena. */
export type ReviewQueue = { due: ReviewItem[]; upcoming: ReviewItem[] };

function parseItem(value: unknown): ReviewItem {
  if (typeof value === 'object' && value !== null && 'problemSlug' in value && 'dueAt' in value) {
    const { problemSlug, dueAt } = value;
    const time = typeof dueAt === 'string' ? Date.parse(dueAt) : Number.NaN;
    if (typeof problemSlug === 'string' && !Number.isNaN(time)) return { problemSlug, dueAt: time };
  }
  throw new Error('Item inválido em /review/queue.');
}

/** Valida o JSON de `GET /review/queue`. */
export function parseReviewQueue(data: unknown): ReviewQueue {
  if (typeof data === 'object' && data !== null && 'due' in data && 'upcoming' in data) {
    const { due, upcoming } = data;
    if (Array.isArray(due) && Array.isArray(upcoming)) {
      return { due: due.map(parseItem), upcoming: upcoming.map(parseItem) };
    }
  }
  throw new Error('Resposta inválida de /review/queue.');
}

export async function fetchReviewQueue(): Promise<ReviewQueue> {
  return parseReviewQueue(await apiFetch('/review/queue'));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Há quanto tempo a revisão venceu, para a coluna de respostas. */
export function formatOverdue(dueAt: number, now: number): string {
  const days = Math.floor(Math.max(0, now - dueAt) / DAY_MS);
  if (days === 0) return 'venceu hoje';
  return days === 1 ? 'há 1 dia' : `há ${days} dias`;
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** Data e hora da próxima revisão, como no Histórico ("28/12 15:01"). */
export function formatDueDate(dueAt: number): string {
  return dateFormat.format(dueAt).replace(',', '');
}
