'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSetHintsUsed } from '@/features/problem/use-problem-progress';
import {
  buildChatRequest,
  fetchHistory,
  type HistoryMessage,
  streamChat,
  streamFailure,
  type TutorContextInput,
  type TutorFailure,
  toTutorFailure,
} from './tutor-api';

// A conversa com o tutor. O histórico vem da API pelo TanStack Query; a resposta em streaming
// fica fora dele (ADR 0009), num estado próprio, e só entra no cache quando termina.

const historyKey = (slug: string) => ['tutor', 'history', slug] as const;

/** A pergunta enviada e o que já chegou da resposta. */
export type PendingTurn = { question: string; answer: string };

type UseTutorChatOptions = {
  slug: string;
  /** Só com login: sem conta, a gaveta convida a entrar e nada é pedido à API. */
  enabled: boolean;
  /** O momento do usuário no problema, lido na hora do envio (código atual, passos abertos…). */
  readContext: () => TutorContextInput;
};

export function useTutorChat({ slug, enabled, readContext }: UseTutorChatOptions) {
  const queryClient = useQueryClient();
  const setHintsUsed = useSetHintsUsed(slug);
  const history = useQuery<HistoryMessage[]>({
    queryKey: historyKey(slug),
    queryFn: () => fetchHistory(slug),
    enabled,
    // O cache é atualizado a cada resposta; recarregar só traria o que já está na tela.
    staleTime: Number.POSITIVE_INFINITY,
  });
  const [pending, setPending] = useState<PendingTurn | null>(null);
  const [failure, setFailure] = useState<TutorFailure | null>(null);
  const abort = useRef<AbortController | null>(null);
  const read = useRef(readContext);
  read.current = readContext;

  // Trocar de problema (ou sair da tela) fecha o stream: a API não grava a resposta pela metade.
  // biome-ignore lint/correctness/useExhaustiveDependencies: o efeito existe para rodar a cada troca de problema.
  useEffect(() => {
    setPending(null);
    setFailure(null);
    return () => {
      abort.current?.abort();
      abort.current = null;
    };
  }, [slug]);

  /** Envia a pergunta. Devolve `false` se não houve resposta (a gaveta devolve o texto ao campo). */
  const send = useCallback(
    async (question: string): Promise<boolean> => {
      if (abort.current) return false;
      const request = buildChatRequest(read.current(), question);
      if (!request.message) return false;
      const controller = new AbortController();
      abort.current = controller;
      const askedAt = Date.now();
      let answer = '';
      setFailure(null);
      setPending({ question: request.message, answer });
      try {
        for await (const event of streamChat(request, controller.signal)) {
          if (event.type === 'delta') {
            answer += event.text;
            setPending({ question: request.message, answer });
          } else if (event.type === 'done') {
            queryClient.setQueryData<HistoryMessage[]>(historyKey(slug), (current = []) => [
              ...current,
              { role: 'user', content: request.message, createdAt: askedAt },
              { role: 'assistant', content: answer, createdAt: Date.now() },
            ]);
            setHintsUsed(event.hintsUsed);
            return true;
          } else {
            setFailure(streamFailure(event));
            return false;
          }
        }
        // O stream fechou sem `done`: a API não gravou nada.
        setFailure(toTutorFailure(null));
        return false;
      } catch (error) {
        if (controller.signal.aborted) return false;
        setFailure(toTutorFailure(error));
        return false;
      } finally {
        if (abort.current === controller) abort.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    },
    [queryClient, setHintsUsed, slug],
  );

  return {
    messages: history.data ?? [],
    loadingHistory: enabled && history.isPending,
    historyFailed: history.isError,
    pending,
    failure,
    send,
  };
}
