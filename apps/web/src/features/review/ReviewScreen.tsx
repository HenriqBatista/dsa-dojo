'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ChevronRight, LoaderCircle, LogIn, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect } from 'react';
import { meKey, useMe } from '@/features/auth/use-session';
import { formatDueDate, formatOverdue, type ReviewItem } from './review-api';
import { isUnauthorized, useReviewQueue } from './use-review-queue';

export type ReviewProblem = { title: string; patternName: string; difficultyName: string };

const command =
  'inline-flex h-9 items-center gap-2 border border-rule px-3 font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink hover:bg-tone-1';

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p role="status" aria-live="polite" className="mt-8 flex items-center gap-2 text-sm text-tone-6">
      <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" strokeWidth={1.75} />
      {children}
    </p>
  );
}

function ReviewRow({
  number,
  item,
  problem,
  answer,
  muted = false,
}: {
  number: number;
  item: ReviewItem;
  problem: ReviewProblem;
  answer: string;
  muted?: boolean;
}) {
  return (
    <li className="border-t border-rule">
      <Link
        href={`/problems/${item.problemSlug}`}
        className="group grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-2 py-4 hover:bg-tone-1"
      >
        <span className="pl-1 font-label text-lg font-semibold tabular-nums text-tone-5">{number}</span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className={`font-label text-lg font-semibold ${muted ? 'text-tone-6' : 'text-ink'}`}>
            {problem.title}
          </span>
          <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />
        </span>
        <span className="flex items-center gap-3 pr-1 text-sm text-tone-6">
          <span className="hidden sm:inline">
            {problem.patternName} · {problem.difficultyName}
          </span>
          <span className={`font-mono text-xs tabular-nums ${muted ? 'text-tone-6' : 'text-ink'}`}>{answer}</span>
          <ChevronRight aria-hidden className="size-4 text-tone-4 group-hover:text-ink" strokeWidth={2} />
        </span>
      </Link>
    </li>
  );
}

// A fila de revisão: os problemas vencidos primeiro e, embaixo, as próximas revisões. Só com login,
// porque sem login o progresso fica no navegador.
export function ReviewScreen({ problems }: { problems: Record<string, ReviewProblem> }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const queue = useReviewQueue(me.data != null);
  // A sessão expirou com o usuário ainda no cache: trata como sem login e confere o `/auth/me`.
  const expired = isUnauthorized(queue.error);
  const loggedIn = me.data != null && !expired;

  useEffect(() => {
    if (expired) void queryClient.invalidateQueries({ queryKey: meKey });
  }, [expired, queryClient]);

  if (me.isPending || (loggedIn && queue.isPending)) {
    return <Waiting>Carregando a fila de revisão…</Waiting>;
  }

  if (me.isError || (queue.isError && !expired)) {
    return (
      <div className="mt-8">
        <p className="text-tone-7">A API não respondeu. Pode ser que ela esteja acordando; tente de novo.</p>
        <button
          type="button"
          onClick={() => (me.isError ? me.refetch() : queue.refetch())}
          className={`mt-4 ${command}`}
        >
          <RotateCw aria-hidden className="size-3.5" strokeWidth={2} />
          Tentar de novo
        </button>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="mt-8">
        <p className="max-w-prose text-tone-7">
          A fila de revisão usa o progresso gravado na sua conta. Entre com o GitHub para ver o que está na hora de
          rever. O progresso feito sem login vai junto.
        </p>
        <Link href="/login" className={`mt-4 ${command}`}>
          <LogIn aria-hidden className="size-3.5" strokeWidth={2} />
          Entrar
        </Link>
      </div>
    );
  }

  if (!queue.data) return <Waiting>Carregando a fila de revisão…</Waiting>;

  // Um problema que saiu do conteúdo não tem para onde levar.
  const known = (items: ReviewItem[]) =>
    items.flatMap((item) => {
      const problem = problems[item.problemSlug];
      return problem ? [{ item, problem }] : [];
    });
  const due = known(queue.data.due);
  const upcoming = known(queue.data.upcoming);
  // O instante da resposta, e não um `Date.now()` no render.
  const now = queue.dataUpdatedAt;
  const next = upcoming[0]?.item;

  return (
    <>
      {due.length > 0 ? (
        <ol className="mt-8 border-b border-rule" aria-label="Revisões vencidas">
          {due.map(({ item, problem }, index) => (
            <ReviewRow
              key={item.problemSlug}
              number={index + 1}
              item={item}
              problem={problem}
              answer={formatOverdue(item.dueAt, now)}
            />
          ))}
        </ol>
      ) : (
        <p className="mt-8 border-y border-rule py-4 text-tone-7">
          Nada para revisar hoje.
          {next ? (
            <>
              {' '}
              A próxima revisão é em <span className="font-mono text-sm tabular-nums">{formatDueDate(next.dueAt)}</span>
              .
            </>
          ) : (
            ' Resolva um problema e ele volta para cá na hora de rever.'
          )}
        </p>
      )}

      {upcoming.length > 0 && (
        <section className="mt-12" aria-labelledby="upcoming-title">
          <h2
            id="upcoming-title"
            className="font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink"
          >
            Próximas
          </h2>
          <ol className="mt-3 border-b border-rule">
            {upcoming.map(({ item, problem }, index) => (
              <ReviewRow
                key={item.problemSlug}
                number={index + 1}
                item={item}
                problem={problem}
                answer={formatDueDate(item.dueAt)}
                muted
              />
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
