// Toda chamada à API passa por aqui. O caminho é relativo a /api, que o next.config.ts reescreve
// para o FastAPI: o cookie de sessão (httpOnly) vai junto por ser o mesmo domínio.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** O `details` do erro da API (por exemplo, o `retryAt` do limite do tutor). */
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Lê o formato de erro da API (`{ error: { code, message } }`), com um padrão se vier outra coisa. */
export function readApiError(status: number, body: unknown): ApiError {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const error: unknown = body.error;
    if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
      const { code, message } = error;
      const details = 'details' in error ? error.details : undefined;
      if (typeof code === 'string' && typeof message === 'string') {
        const extra = typeof details === 'object' && details !== null ? (details as Record<string, unknown>) : {};
        return new ApiError(status, code, message, extra);
      }
    }
  }
  return new ApiError(status, 'UNKNOWN', 'A API não respondeu como esperado.');
}

/** Faz a requisição e devolve o JSON como `unknown`: quem chama valida o formato. */
export async function apiFetch(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...init?.headers },
  });
  if (response.status === 204) return null;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw readApiError(response.status, body);
  return body;
}

/**
 * Abre uma resposta em streaming (SSE) e devolve o corpo. Os erros que a API dá antes de o stream
 * abrir (401, 429, 503) chegam como JSON e viram `ApiError`, como no `apiFetch`.
 */
export async function apiStream(path: string, init?: RequestInit): Promise<ReadableStream<Uint8Array>> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'same-origin',
    headers: { Accept: 'text/event-stream', ...init?.headers },
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw readApiError(response.status, body);
  }
  if (!response.body) throw new ApiError(response.status, 'UNKNOWN', 'A API não respondeu como esperado.');
  return response.body;
}
