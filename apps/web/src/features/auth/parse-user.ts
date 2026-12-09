export type SessionUser = {
  id: number;
  githubLogin: string;
  name: string | null;
  avatarUrl: string | null;
};

const isStringOrNull = (value: unknown): value is string | null => value === null || typeof value === 'string';

/** Valida o JSON de `GET /auth/me`. */
export function parseUser(data: unknown): SessionUser {
  if (typeof data === 'object' && data !== null) {
    const { id, githubLogin, name, avatarUrl } = data as Record<string, unknown>;
    if (
      typeof id === 'number' &&
      typeof githubLogin === 'string' &&
      isStringOrNull(name) &&
      isStringOrNull(avatarUrl)
    ) {
      return { id, githubLogin, name, avatarUrl };
    }
  }
  throw new Error('Resposta inválida de /auth/me.');
}
