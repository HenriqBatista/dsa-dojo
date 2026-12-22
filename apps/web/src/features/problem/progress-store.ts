// Formato do progresso e as transições dele, sem React, para testar. Sem login, o progresso fica no
// localStorage neste formato; com login, a API devolve o mesmo formato (progress-api.ts) e estas
// transições fazem o update otimista.

/** Prefixo das chaves do progresso local: `dsa-dojo:progress:<slug>`. */
export const PROGRESS_KEY_PREFIX = 'dsa-dojo:progress:';
export const progressStorageKey = (slug: string) => `${PROGRESS_KEY_PREFIX}${slug}`;

export type SubmissionLang = 'ts' | 'py';

/** Uma tentativa gravada pelo Submeter. Tempos em ms desde `startedAt`, como os passos abertos. */
export type Submission = {
  at: number;
  /** Data e hora reais (epoch), para mostrar no Histórico. */
  submittedAt: number;
  lang: SubmissionLang;
  status: 'ok' | 'timeout' | 'compile-error';
  passed: number;
  total: number;
  /** Ajuda usada até a tentativa. */
  openedSteps: number;
  solutionOpened: boolean;
  code: string;
  durationMs: number;
};

export type ProblemProgress = {
  startedAt: number;
  openedSteps: Record<number, number>;
  solutionOpenedAt: number | null;
  /** Em ordem de envio; no máximo `MAX_SUBMISSIONS`. */
  submissions: Submission[];
  /** O primeiro Submeter com todos os casos passando (ms desde `startedAt`). */
  solvedAt: number | null;
  /** Dicas pedidas ao tutor. Só com login (o tutor exige conta); no progresso local fica ausente. */
  hintsUsed?: number;
  /** Só com login, com a revisão vencida (a fila de revisão é da API). */
  review?: ReviewHelp;
};

/**
 * A revisão vencida e a ajuda aberta desde o vencimento (ms desde `startedAt` da última abertura).
 * Durante a revisão, o que só foi aberto antes do vencimento aparece fechado de novo.
 */
export type ReviewHelp = {
  dueAt: number;
  openedSteps: Record<number, number>;
  solutionOpenedAt: number | null;
};

/** O que a tela mostra como aberto: na revisão, só a ajuda aberta desde o vencimento. */
export function progressInView(progress: ProblemProgress): ProblemProgress {
  const { review } = progress;
  if (!review) return progress;
  return { ...progress, openedSteps: review.openedSteps, solutionOpenedAt: review.solutionOpenedAt };
}

export const MAX_SUBMISSIONS = 30;

const STATUSES: Submission['status'][] = ['ok', 'timeout', 'compile-error'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function parseSubmission(value: unknown): Submission | null {
  if (!isRecord(value)) return null;
  const { at, submittedAt, lang, status, passed, total, openedSteps, solutionOpened, code, durationMs } = value;
  if (
    !isNumber(at) ||
    !isNumber(submittedAt) ||
    (lang !== 'ts' && lang !== 'py') ||
    !STATUSES.includes(status as Submission['status']) ||
    !isNumber(passed) ||
    !isNumber(total) ||
    !isNumber(openedSteps) ||
    typeof solutionOpened !== 'boolean' ||
    typeof code !== 'string' ||
    !isNumber(durationMs)
  ) {
    return null;
  }
  return {
    at,
    submittedAt,
    lang,
    status: status as Submission['status'],
    passed,
    total,
    openedSteps,
    solutionOpened,
    code,
    durationMs,
  };
}

export function emptyProgress(now: number): ProblemProgress {
  return { startedAt: now, openedSteps: {}, solutionOpenedAt: null, submissions: [], solvedAt: null };
}

/**
 * Lê o progresso gravado. Aceita o formato antigo (sem `submissions` e `solvedAt`); uma submissão
 * inválida é descartada sem perder o resto. Devolve `null` se o essencial estiver corrompido.
 */
export function parseProgress(raw: unknown): ProblemProgress | null {
  if (!isRecord(raw) || !isNumber(raw.startedAt) || !isRecord(raw.openedSteps)) return null;
  if (raw.solutionOpenedAt !== null && !isNumber(raw.solutionOpenedAt)) return null;
  const openedSteps: Record<number, number> = {};
  for (const [step, at] of Object.entries(raw.openedSteps)) {
    if (isNumber(at)) openedSteps[Number(step)] = at;
  }
  const submissions = Array.isArray(raw.submissions)
    ? raw.submissions.map(parseSubmission).filter((s): s is Submission => s !== null)
    : [];
  return {
    startedAt: raw.startedAt,
    openedSteps,
    solutionOpenedAt: raw.solutionOpenedAt,
    submissions,
    solvedAt: isNumber(raw.solvedAt) ? raw.solvedAt : null,
  };
}

/** Abre o passo `index`. Abrir de novo não muda o primeiro instante; na revisão, reabre o passo. */
export function withStepOpened(progress: ProblemProgress, index: number, now: number): ProblemProgress {
  const at = Math.max(0, now - progress.startedAt);
  const { review } = progress;
  const reopen = review !== undefined && !(index in review.openedSteps);
  const reopened = reopen ? { review: { ...review, openedSteps: { ...review.openedSteps, [index]: at } } } : {};
  if (index in progress.openedSteps) return reopen ? { ...progress, ...reopened } : progress;
  return { ...progress, ...reopened, openedSteps: { ...progress.openedSteps, [index]: at } };
}

/** Marca a solução como vista. Só o primeiro instante conta; na revisão, reabre a solução. */
export function withSolutionOpened(progress: ProblemProgress, now: number): ProblemProgress {
  const at = Math.max(0, now - progress.startedAt);
  const { review } = progress;
  const reopen = review !== undefined && review.solutionOpenedAt === null;
  const reopened = reopen ? { review: { ...review, solutionOpenedAt: at } } : {};
  if (progress.solutionOpenedAt !== null) return reopen ? { ...progress, ...reopened } : progress;
  return { ...progress, ...reopened, solutionOpenedAt: at };
}

export type SubmissionInput = Omit<Submission, 'at' | 'submittedAt' | 'openedSteps' | 'solutionOpened'>;

/** Grava uma tentativa. O problema fica resolvido no primeiro envio que passa em todos os casos. */
export function addSubmission(progress: ProblemProgress, input: SubmissionInput, now: number): ProblemProgress {
  const at = Math.max(0, now - progress.startedAt);
  const submission: Submission = {
    ...input,
    at,
    submittedAt: now,
    openedSteps: Object.keys(progress.openedSteps).length,
    solutionOpened: progress.solutionOpenedAt !== null,
  };
  const solved = input.status === 'ok' && input.total > 0 && input.passed === input.total;
  return {
    ...progress,
    submissions: [...progress.submissions, submission].slice(-MAX_SUBMISSIONS),
    solvedAt: progress.solvedAt ?? (solved ? at : null),
  };
}
