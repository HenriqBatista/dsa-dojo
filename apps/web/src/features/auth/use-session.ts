'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/lib/api';
import { parseUser, type SessionUser } from './parse-user';

export const meKey = ['auth', 'me'] as const;

/** Usuário logado, ou `null` sem sessão. Sem login, o app funciona igual (PRODUCT.md). */
export function useMe() {
  return useQuery<SessionUser | null>({
    queryKey: meKey,
    queryFn: async () => {
      try {
        return parseUser(await apiFetch('/auth/me'));
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      // Nada do usuário fica no cache depois de sair (progresso, submissões...).
      queryClient.setQueryData(meKey, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== meKey[0] });
    },
  });
}
