import { describe, expect, it } from 'vitest';
import { loginError } from './login-error';

describe('loginError', () => {
  it('não mostra nada sem erro', () => {
    expect(loginError(null)).toBeNull();
    expect(loginError('')).toBeNull();
  });

  it('fora da lista de acesso, explica que dá para usar sem entrar', () => {
    const error = loginError('not-allowed');
    expect(error?.denied).toBe(true);
    expect(error?.message).toContain('usar tudo sem entrar');
  });

  it('nos outros erros, sugere tentar de novo', () => {
    expect(loginError('oauth')).toEqual({ message: 'O GitHub não confirmou a entrada. Tente de novo.', denied: false });
    expect(loginError('outro')?.denied).toBe(false);
  });
});
