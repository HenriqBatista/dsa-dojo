// Chamadas do tutor na API: o chat em streaming (SSE) e o histórico da conversa. A API não conhece
// o conteúdo dos problemas (ADR 0011): o web manda o enunciado e os passos abertos no body.

// Caminho relativo: o Vitest roda sem config e não conhece o alias `@/`.
import { ApiError, apiFetch, apiStream } from '../../lib/api';
import type { RunReport } from '../problem/run-report';
import { createSseParser, parseTutorEvent, type TutorEvent } from './sse';

export type { TutorEvent };

// Os mesmos limites da API (app/modules/tutor/schemas.py): passar deles daria 422.
export const MAX_TITLE_LENGTH = 200;
export const MAX_STATEMENT_LENGTH = 20_000;
export const MAX_STEP_LENGTH = 10_000;
export const MAX_TEST_SUMMARY_LENGTH = 5_000;
export const MAX_MESSAGE_LENGTH = 2_000;
const MAX_CODE_LENGTH = 50_000;
const MAX_OPENED_STEPS = 100;

export type TutorLang = 'ts' | 'py';

/** O body de `POST /tutor/chat`. */
export type ChatRequest = {
  problemSlug: string;
  title: string;
  statement: string;
  openedSteps: string[];
  lang: TutorLang;
  code: string;
  testSummary: string | null;
  message: string;
};

export type TutorContextInput = {
  slug: string;
  title: string;
  statement: string;
  /** O texto de todos os passos, na ordem do raciocínio. */
  steps: string[];
  /** Os índices dos passos que o usuário abriu (como `openedSteps` do progresso). */
  openedIndices: number[];
  lang: TutorLang;
  code: string;
  report: RunReport | null;
};

const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max) : text);

/** O resultado da última execução como texto: o resumo e o console (que já não tem dados dos ocultos). */
export function summarizeReport(report: RunReport | null): string | null {
  if (!report) return null;
  const lines = report.console.map((line) => (line.prefix ? `${line.prefix} › ${line.text}` : line.text));
  return clip([report.summary, ...lines].join('\n'), MAX_TEST_SUMMARY_LENGTH);
}

/** Monta o body do chat, cortando cada parte no limite da API. */
export function buildChatRequest(input: TutorContextInput, message: string): ChatRequest {
  const openedSteps = [...new Set(input.openedIndices)]
    .filter((index) => index >= 0 && index < input.steps.length)
    .sort((a, b) => a - b)
    .slice(0, MAX_OPENED_STEPS)
    .map((index) => clip(input.steps[index] ?? '', MAX_STEP_LENGTH));
  return {
    problemSlug: input.slug,
    title: clip(input.title, MAX_TITLE_LENGTH),
    statement: clip(input.statement, MAX_STATEMENT_LENGTH),
    openedSteps,
    lang: input.lang,
    code: clip(input.code, MAX_CODE_LENGTH),
    testSummary: summarizeReport(input.report),
    message: clip(message.trim(), MAX_MESSAGE_LENGTH),
  };
}

/**
 * Uma dica em streaming: os eventos `delta` e, no fim, um `done` ou um `error`. Os erros de antes
 * do stream (401, 429, 503) saem como `ApiError`; `signal` aborta a leitura.
 */
export async function* streamChat(request: ChatRequest, signal?: AbortSignal): AsyncGenerator<TutorEvent> {
  const body = await apiStream('/tutor/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      // `stream: true`: um caractere acentuado pode chegar partido entre dois pedaços.
      for (const raw of parser.push(decoder.decode(value, { stream: true }))) {
        const event = parseTutorEvent(raw);
        if (event) yield event;
      }
    }
  } finally {
    // Se quem lê parar antes (abortou, desmontou), a conexão fecha: o servidor não grava nada.
    await reader.cancel().catch(() => undefined);
  }
}

export type HistoryMessage = { role: 'user' | 'assistant'; content: string; createdAt: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Valida o JSON de `GET /tutor/history/{slug}`. */
export function parseHistory(data: unknown): HistoryMessage[] {
  if (!Array.isArray(data)) throw new Error('Resposta inválida de /tutor/history.');
  return data.map((item) => {
    if (isRecord(item)) {
      const { role, content, createdAt } = item;
      const at = typeof createdAt === 'string' ? Date.parse(createdAt) : Number.NaN;
      if ((role === 'user' || role === 'assistant') && typeof content === 'string' && !Number.isNaN(at)) {
        return { role, content, createdAt: at };
      }
    }
    throw new Error('Mensagem inválida em /tutor/history.');
  });
}

export async function fetchHistory(slug: string): Promise<HistoryMessage[]> {
  return parseHistory(await apiFetch(`/tutor/history/${encodeURIComponent(slug)}`));
}

/** O que a gaveta mostra quando o tutor não respondeu. */
export type TutorFailure =
  | { kind: 'login' }
  | { kind: 'unconfigured' }
  | { kind: 'limit'; retryAt: number | null }
  | { kind: 'unavailable'; message: string };

const UNAVAILABLE = 'O tutor não conseguiu responder agora. Tente de novo em instantes.';

/** Traduz um erro (da API, do stream ou da rede) no estado que a gaveta mostra. */
export function toTutorFailure(error: unknown): TutorFailure {
  if (error instanceof ApiError) {
    if (error.status === 401) return { kind: 'login' };
    if (error.code === 'TUTOR_NOT_CONFIGURED') return { kind: 'unconfigured' };
    if (error.code === 'TUTOR_LIMIT_REACHED') {
      const { retryAt } = error.details;
      const at = typeof retryAt === 'string' ? Date.parse(retryAt) : Number.NaN;
      return { kind: 'limit', retryAt: Number.isNaN(at) ? null : at };
    }
    if (error.code !== 'UNKNOWN') return { kind: 'unavailable', message: error.message };
  }
  return { kind: 'unavailable', message: UNAVAILABLE };
}

/** O `event: error` do stream: o provedor falhou no meio e nada foi gravado. */
export function streamFailure(event: { code: string; message: string }): TutorFailure {
  return { kind: 'unavailable', message: event.message || UNAVAILABLE };
}
