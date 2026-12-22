// Progresso e submissões na API (com login). As respostas são validadas e convertidas para o mesmo
// `ProblemProgress` do progresso local, assim as telas não sabem de onde ele veio.

// Caminho relativo: o Vitest roda sem config e não conhece o alias `@/`.
import { ApiError, apiFetch } from '../../lib/api';
import {
  MAX_SUBMISSIONS,
  PROGRESS_KEY_PREFIX,
  type ProblemProgress,
  parseProgress,
  type ReviewHelp,
  type Submission,
  type SubmissionInput,
} from './progress-store';

export type ProgressSummary = { problemSlug: string; solved: boolean; attempts: number };

/** Progresso local de um problema, no formato que `POST /progress/import` recebe. */
export type ImportedProgress = ProblemProgress & { problemSlug: string };

// Os mesmos limites da API (app/schemas.py): o que passar disso faria o import inteiro falhar.
const SLUG_PATTERN = /^[a-z0-9-]{1,100}$/;
const MAX_CODE_LENGTH = 50_000;
const MAX_STEP_INDEX = 99;

/** Ms inteiro e não negativo: o local pode ter fração (`performance.now()`) ou negativo (relógio). */
const toMs = (value: number) => Math.max(0, Math.round(value));
const toMsOrNull = (value: number | null) => (value === null ? null : toMs(value));

/** Deixa o progresso local dentro do que a API aceita, para o import não falhar por um valor. */
function normalizeForImport(progress: ProblemProgress): ProblemProgress {
  const openedSteps: Record<number, number> = {};
  for (const [step, at] of Object.entries(progress.openedSteps)) {
    const index = Number(step);
    if (Number.isInteger(index) && index >= 0 && index <= MAX_STEP_INDEX) openedSteps[index] = toMs(at);
  }
  const submissions = progress.submissions
    .filter((s) => s.code.length <= MAX_CODE_LENGTH)
    .slice(-MAX_SUBMISSIONS)
    .map((s) => ({
      ...s,
      at: toMs(s.at),
      submittedAt: toMs(s.submittedAt),
      passed: toMs(s.passed),
      total: toMs(s.total),
      openedSteps: toMs(s.openedSteps),
      durationMs: toMs(s.durationMs),
    }));
  return {
    startedAt: toMs(progress.startedAt),
    openedSteps,
    solutionOpenedAt: toMsOrNull(progress.solutionOpenedAt),
    submissions,
    solvedAt: toMsOrNull(progress.solvedAt),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isMsOrNull = (value: unknown): value is number | null => value === null || isNumber(value);

function parseDate(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

const STATUSES: Submission['status'][] = ['ok', 'timeout', 'compile-error'];

function parseApiSubmission(value: unknown, startedAt: number): Submission {
  if (isRecord(value)) {
    const { createdAt, lang, status, passed, total, openedSteps, solutionOpened, code, durationMs } = value;
    const submittedAt = parseDate(createdAt);
    if (
      submittedAt !== null &&
      (lang === 'ts' || lang === 'py') &&
      STATUSES.includes(status as Submission['status']) &&
      isNumber(passed) &&
      isNumber(total) &&
      isNumber(openedSteps) &&
      typeof solutionOpened === 'boolean' &&
      typeof code === 'string' &&
      isNumber(durationMs)
    ) {
      return {
        at: Math.max(0, submittedAt - startedAt),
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
  }
  throw new Error('Submissão inválida na resposta da API.');
}

function parseSteps(value: Record<string, unknown>): Record<number, number> {
  const steps: Record<number, number> = {};
  for (const [step, at] of Object.entries(value)) {
    if (!isNumber(at)) throw new Error('Passo inválido na resposta da API.');
    steps[Number(step)] = at;
  }
  return steps;
}

/** A revisão vencida (`review`), ou `undefined` se não houver. */
function parseApiReview(value: unknown): ReviewHelp | undefined {
  if (value === undefined || value === null) return undefined;
  if (isRecord(value)) {
    const { dueAt, openedSteps, solutionOpenedAtMs } = value;
    const due = parseDate(dueAt);
    if (due !== null && isRecord(openedSteps) && isMsOrNull(solutionOpenedAtMs)) {
      return { dueAt: due, openedSteps: parseSteps(openedSteps), solutionOpenedAt: solutionOpenedAtMs };
    }
  }
  throw new Error('Revisão inválida na resposta da API.');
}

/** Valida o JSON de progresso da API e converte para o formato local (tempos em ms desde o início). */
export function parseApiProgress(data: unknown): ProblemProgress {
  if (isRecord(data)) {
    const { startedAt, openedSteps, solutionOpenedAtMs, solvedAtMs, hintsUsed, submissions } = data;
    const review = parseApiReview(data.review);
    const start = parseDate(startedAt);
    if (
      start !== null &&
      isRecord(openedSteps) &&
      isMsOrNull(solutionOpenedAtMs) &&
      isMsOrNull(solvedAtMs) &&
      isNumber(hintsUsed) &&
      Array.isArray(submissions)
    ) {
      return {
        startedAt: start,
        openedSteps: parseSteps(openedSteps),
        solutionOpenedAt: solutionOpenedAtMs,
        submissions: submissions.map((s) => parseApiSubmission(s, start)),
        solvedAt: solvedAtMs,
        hintsUsed,
        ...(review ? { review } : {}),
      };
    }
  }
  throw new Error('Resposta inválida de /progress.');
}

/** Valida o JSON de `GET /progress` (e de `POST /progress/import`). */
export function parseProgressList(data: unknown): ProgressSummary[] {
  if (Array.isArray(data)) {
    return data.map((item) => {
      if (isRecord(item)) {
        const { problemSlug, solved, attempts } = item;
        if (typeof problemSlug === 'string' && typeof solved === 'boolean' && isNumber(attempts)) {
          return { problemSlug, solved, attempts };
        }
      }
      throw new Error('Item inválido em /progress.');
    });
  }
  throw new Error('Resposta inválida de /progress.');
}

type ReadableStorage = Pick<Storage, 'length' | 'key' | 'getItem'>;

/**
 * Junta todo o progresso local para o import do primeiro login. Ignora valores corrompidos,
 * passos fora do intervalo e submissões com código maior que o limite da API, e arredonda os tempos
 * (sem negativos), para que um item ruim não barre o resto.
 */
export function collectLocalProgress(storage: ReadableStorage): ImportedProgress[] {
  const problems: ImportedProgress[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(PROGRESS_KEY_PREFIX)) continue;
    const problemSlug = key.slice(PROGRESS_KEY_PREFIX.length);
    if (!SLUG_PATTERN.test(problemSlug)) continue;
    let progress: ProblemProgress | null = null;
    try {
      progress = parseProgress(JSON.parse(storage.getItem(key) ?? 'null'));
    } catch {
      // Valor corrompido: fica de fora.
    }
    if (!progress) continue;
    problems.push({ problemSlug, ...normalizeForImport(progress) });
  }
  return problems;
}

/**
 * Impressão digital (SHA-256) do progresso local coletado. A migração compara com a última que foi
 * para a API e só importa de novo se mudou: progresso feito sem login depois da primeira migração
 * também chega lá. Não depende da ordem das chaves no localStorage.
 */
export async function progressFingerprint(problems: ImportedProgress[]): Promise<string> {
  const sorted = [...problems].sort((a, b) => a.problemSlug.localeCompare(b.problemSlug));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(sorted)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const progressPath = (slug: string) => `/progress/${encodeURIComponent(slug)}`;
const post = (path: string, body?: unknown) =>
  apiFetch(path, {
    method: 'POST',
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });

/** O progresso do problema, ou `null` se ainda não foi começado. */
export async function fetchProgress(slug: string): Promise<ProblemProgress | null> {
  try {
    return parseApiProgress(await apiFetch(progressPath(slug)));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Começa o problema (o relógio parte daqui). Se já foi começado, só devolve o progresso. */
export async function startProgress(slug: string): Promise<ProblemProgress> {
  return parseApiProgress(await post(progressPath(slug)));
}

export async function openStepRemote(slug: string, index: number): Promise<ProblemProgress> {
  return parseApiProgress(await post(`${progressPath(slug)}/steps/${index}`));
}

export async function openSolutionRemote(slug: string): Promise<ProblemProgress> {
  return parseApiProgress(await post(`${progressPath(slug)}/solution`));
}

/** Grava um Submeter. A ajuda usada até ali o servidor tira do próprio progresso. */
export async function createSubmission(slug: string, input: SubmissionInput): Promise<ProblemProgress> {
  return parseApiProgress(await post('/submissions', { problemSlug: slug, ...input }));
}

export async function fetchProgressList(): Promise<ProgressSummary[]> {
  return parseProgressList(await apiFetch('/progress'));
}

export async function importProgress(problems: ImportedProgress[]): Promise<ProgressSummary[]> {
  return parseProgressList(await post('/progress/import', { problems }));
}
