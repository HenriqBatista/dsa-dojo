import { describe, expect, it } from 'vitest';
import { readApiError } from './api';

describe('readApiError', () => {
  it('lê o código e a mensagem do formato de erro da API', () => {
    const error = readApiError(401, { error: { code: 'UNAUTHENTICATED', message: 'Faça login.', details: {} } });
    expect(error.status).toBe(401);
    expect(error.code).toBe('UNAUTHENTICATED');
    expect(error.message).toBe('Faça login.');
  });

  it('usa um erro padrão quando a resposta não segue o formato', () => {
    expect(readApiError(502, null).code).toBe('UNKNOWN');
    expect(readApiError(500, { detail: 'x' }).code).toBe('UNKNOWN');
  });
});
