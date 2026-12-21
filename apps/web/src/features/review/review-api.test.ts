import { describe, expect, it } from 'vitest';
import { formatOverdue, parseReviewQueue } from './review-api';

describe('parseReviewQueue', () => {
  it('converte as datas para epoch ms e mantém a ordem', () => {
    const queue = parseReviewQueue({
      due: [
        { problemSlug: 'two-sum', dueAt: '2026-12-18T12:00:00Z' },
        { problemSlug: 'valid-anagram', dueAt: '2026-12-19T12:00:00+00:00' },
      ],
      upcoming: [{ problemSlug: 'contains-duplicate', dueAt: '2026-12-25T09:30:00Z' }],
    });

    expect(queue.due.map((item) => item.problemSlug)).toEqual(['two-sum', 'valid-anagram']);
    expect(queue.due[0]?.dueAt).toBe(Date.UTC(2026, 11, 18, 12));
    expect(queue.upcoming).toEqual([{ problemSlug: 'contains-duplicate', dueAt: Date.UTC(2026, 11, 25, 9, 30) }]);
  });

  it('aceita a fila vazia', () => {
    expect(parseReviewQueue({ due: [], upcoming: [] })).toEqual({ due: [], upcoming: [] });
  });

  it('rejeita formatos inválidos', () => {
    expect(() => parseReviewQueue(null)).toThrow();
    expect(() => parseReviewQueue({ due: [] })).toThrow();
    expect(() => parseReviewQueue({ due: [{ problemSlug: 'two-sum', dueAt: 'ontem' }], upcoming: [] })).toThrow();
    expect(() => parseReviewQueue({ due: [{ dueAt: '2026-12-18T12:00:00Z' }], upcoming: [] })).toThrow();
  });
});

describe('formatOverdue', () => {
  const now = Date.UTC(2026, 11, 21, 12);
  const hours = (n: number) => n * 60 * 60 * 1000;

  it('conta os dias inteiros desde o vencimento', () => {
    expect(formatOverdue(now - hours(5), now)).toBe('venceu hoje');
    expect(formatOverdue(now - hours(30), now)).toBe('há 1 dia');
    expect(formatOverdue(now - hours(24 * 3 + 1), now)).toBe('há 3 dias');
  });

  it('não fica negativo se o relógio do navegador estiver atrasado', () => {
    expect(formatOverdue(now + hours(1), now)).toBe('venceu hoje');
  });
});
