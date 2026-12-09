import { describe, expect, it } from 'vitest';
import { parseUser } from './parse-user';

describe('parseUser', () => {
  it('aceita o usuário da API', () => {
    const user = { id: 1, githubLogin: 'henrique', name: null, avatarUrl: 'https://a/1' };
    expect(parseUser(user)).toEqual(user);
  });

  it('recusa formatos inesperados', () => {
    expect(() => parseUser(null)).toThrow();
    expect(() => parseUser({ id: '1', githubLogin: 'h', name: null, avatarUrl: null })).toThrow();
    expect(() => parseUser({ id: 1, name: null, avatarUrl: null })).toThrow();
  });
});
