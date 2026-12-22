import { describe, expect, it } from 'vitest';
import { ApiError } from '../../lib/api';
import type { RunReport } from '../problem/run-report';
import {
  buildChatRequest,
  MAX_MESSAGE_LENGTH,
  MAX_STATEMENT_LENGTH,
  MAX_TEST_SUMMARY_LENGTH,
  parseHistory,
  summarizeReport,
  type TutorContextInput,
  toTutorFailure,
} from './tutor-api';

const report: RunReport = {
  kind: 'run',
  lang: 'ts',
  status: 'ok',
  visible: [],
  hidden: null,
  console: [
    { kind: 'header', text: 'Rodar · TypeScript · 2/3 passaram · 4 ms' },
    { kind: 'log', prefix: 'caso 1', text: 'i = 0' },
  ],
  summary: 'Rodar: 2 de 3 casos passaram.',
  passed: 2,
  total: 3,
};

const input: TutorContextInput = {
  slug: 'two-sum',
  title: 'Soma de Dois',
  statement: 'Ache dois índices.',
  steps: ['Entenda.', 'Força bruta.', 'Hash map.'],
  openedIndices: [2, 0],
  lang: 'py',
  code: 'def two_sum(): pass',
  report,
};

describe('buildChatRequest', () => {
  it('manda só os passos abertos, em ordem, e o resultado da última execução', () => {
    expect(buildChatRequest(input, '  Por onde começo?  ')).toEqual({
      problemSlug: 'two-sum',
      title: 'Soma de Dois',
      statement: 'Ache dois índices.',
      openedSteps: ['Entenda.', 'Hash map.'],
      lang: 'py',
      code: 'def two_sum(): pass',
      testSummary: 'Rodar: 2 de 3 casos passaram.\nRodar · TypeScript · 2/3 passaram · 4 ms\ncaso 1 › i = 0',
      message: 'Por onde começo?',
    });
  });

  it('sem execução, não manda resumo; ignora índices fora do raciocínio', () => {
    const request = buildChatRequest({ ...input, report: null, openedIndices: [7, 1, 1] }, 'Oi');
    expect(request.testSummary).toBeNull();
    expect(request.openedSteps).toEqual(['Força bruta.']);
  });

  it('corta o que passa dos limites da API', () => {
    const request = buildChatRequest(
      { ...input, statement: 'x'.repeat(MAX_STATEMENT_LENGTH + 10) },
      'y'.repeat(MAX_MESSAGE_LENGTH + 10),
    );
    expect(request.statement).toHaveLength(MAX_STATEMENT_LENGTH);
    expect(request.message).toHaveLength(MAX_MESSAGE_LENGTH);
  });
});

describe('summarizeReport', () => {
  it('corta o resumo no limite', () => {
    const long = { ...report, console: [{ kind: 'log' as const, text: 'z'.repeat(MAX_TEST_SUMMARY_LENGTH) }] };
    expect(summarizeReport(long)).toHaveLength(MAX_TEST_SUMMARY_LENGTH);
  });
});

describe('parseHistory', () => {
  it('converte as datas e mantém a ordem', () => {
    expect(
      parseHistory([
        { role: 'user', content: 'Pergunta', createdAt: '2026-12-22T12:00:00Z' },
        { role: 'assistant', content: 'Dica', createdAt: '2026-12-22T12:00:03+00:00' },
      ]),
    ).toEqual([
      { role: 'user', content: 'Pergunta', createdAt: Date.UTC(2026, 11, 22, 12) },
      { role: 'assistant', content: 'Dica', createdAt: Date.UTC(2026, 11, 22, 12, 0, 3) },
    ]);
  });

  it('rejeita formatos inválidos', () => {
    expect(() => parseHistory(null)).toThrow();
    expect(() => parseHistory([{ role: 'system', content: 'x', createdAt: '2026-12-22T12:00:00Z' }])).toThrow();
    expect(() => parseHistory([{ role: 'user', content: 'x', createdAt: 'ontem' }])).toThrow();
  });
});

describe('toTutorFailure', () => {
  it('reconhece login, tutor sem chave e limite', () => {
    expect(toTutorFailure(new ApiError(401, 'UNAUTHENTICATED', 'Faça login.'))).toEqual({ kind: 'login' });
    expect(toTutorFailure(new ApiError(503, 'TUTOR_NOT_CONFIGURED', 'Sem chave.'))).toEqual({ kind: 'unconfigured' });
    expect(
      toTutorFailure(new ApiError(429, 'TUTOR_LIMIT_REACHED', 'Limite.', { retryAt: '2026-12-22T15:00:00+00:00' })),
    ).toEqual({ kind: 'limit', retryAt: Date.UTC(2026, 11, 22, 15) });
    expect(toTutorFailure(new ApiError(429, 'TUTOR_LIMIT_REACHED', 'Limite.'))).toEqual({
      kind: 'limit',
      retryAt: null,
    });
  });

  it('usa a mensagem da API ou uma padrão', () => {
    expect(toTutorFailure(new ApiError(502, 'TUTOR_UNAVAILABLE', 'Fora do ar.'))).toEqual({
      kind: 'unavailable',
      message: 'Fora do ar.',
    });
    expect(toTutorFailure(new TypeError('Failed to fetch')).kind).toBe('unavailable');
  });
});
