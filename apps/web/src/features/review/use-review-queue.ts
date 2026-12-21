'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/lib/api';
import { fetchReviewQueue, type ReviewQueue } from './review-api';

/** Chave da fila de revisão: um Submeter a invalida (ADR 0009). */
export const reviewQueryKey = ['review', 'queue'] as const;

/** A fila de revisão da API. Só existe com login. */
export function useReviewQueue(enabled: boolean) {
  return useQuery<ReviewQueue>({
    queryKey: reviewQueryKey,
    queryFn: fetchReviewQueue,
    enabled,
    // Sessão expirada não melhora tentando de novo.
    retry: (failures, error) => !isUnauthorized(error) && failures < 3,
  });
}

/** O 401 da API: a sessão acabou (o `useMe` ainda pode ter o usuário em cache). */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
