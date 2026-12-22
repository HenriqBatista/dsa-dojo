import { describe, expect, it } from 'vitest';
import { readApiError } from './api';

describe('readApiError', () => {
  it('lê o código e a mensagem do formato de erro da API', () => {
    const error = readApiError(401, { error: { code: 'UNAUTHENTICATED', message: 'Faça login.', details: {} } });
    expect(error.status).toBe(401);
    expect(error.code).toBe('UNAUTHENTICATED');
    expect(error.message).toBe('Faça login.');
  });

  it('guarda os detalhes do erro', () => {
    const error = readApiError(429, {
      error: { code: 'TUTOR_LIMIT_REACHED', message: 'Limite.', details: { retryAt: '2026-12-22T15:00:00+00:00' } },
    });
    expect(error.details).toEqual({ retryAt: '2026-12-22T15:00:00+00:00' });
    expect(readApiError(401, { error: { code: 'X', message: 'Y' } }).details).toEqual({});
  });

  it('usa um erro padrão quando a resposta não segue o formato', () => {
    expect(readApiError(502, null).code).toBe('UNKNOWN');
    expect(readApiError(500, { detail: 'x' }).code).toBe('UNKNOWN');
  });
});
