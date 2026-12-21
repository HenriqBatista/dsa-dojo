'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useMe } from '@/features/auth/use-session';
import { reviewQueryKey } from '@/features/review/use-review-queue';
import { collectLocalProgress, importProgress, progressFingerprint } from './progress-api';
import { progressQueryRoot } from './use-problem-progress';

/** Impressão digital do último progresso local que foi para a API deste usuário (o local fica intacto). */
export const migrationFlagKey = (userId: number) => `dsa-dojo:progress-migrated:${userId}`;

type MigrationResult = { userId: number; fingerprint: string; imported: boolean };

/**
 * Com login, manda o progresso do localStorage para a API, que mescla com o que já tiver. Só importa
 * de novo se o local mudou desde a última vez (por exemplo, progresso feito depois de sair). O
 * import é idempotente, então repetir não duplica nada. Se falhar, tenta no próximo carregamento.
 */
export function useProgressMigration(): void {
  const { data: user } = useMe();
  const queryClient = useQueryClient();
  const attempted = useRef<number | null>(null);

  const { mutate } = useMutation({
    mutationFn: async (userId: number): Promise<MigrationResult> => {
      const problems = collectLocalProgress(window.localStorage);
      const fingerprint = await progressFingerprint(problems);
      if (window.localStorage.getItem(migrationFlagKey(userId)) === fingerprint) {
        return { userId, fingerprint, imported: false };
      }
      if (problems.length > 0) await importProgress(problems);
      return { userId, fingerprint, imported: problems.length > 0 };
    },
    onSuccess: ({ userId, fingerprint, imported }) => {
      window.localStorage.setItem(migrationFlagKey(userId), fingerprint);
      if (!imported) return;
      void queryClient.invalidateQueries({ queryKey: progressQueryRoot });
      // O import agenda as revisões do que foi resolvido sem login.
      void queryClient.invalidateQueries({ queryKey: reviewQueryKey });
    },
    onError: () => {
      attempted.current = null;
    },
  });

  useEffect(() => {
    if (!user || attempted.current === user.id) return;
    attempted.current = user.id;
    mutate(user.id);
  }, [user, mutate]);
}
