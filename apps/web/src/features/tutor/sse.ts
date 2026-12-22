// Leitura de Server-Sent Events sem EventSource: o EventSource só faz GET, e o chat do tutor é um
// POST com o contexto no body. Funções puras, para testar.

export type RawEvent = { event: string; data: string };

/**
 * Parser incremental: recebe o texto em pedaços (como chegam da rede, cortados em qualquer ponto)
 * e devolve os eventos completos. Um evento termina numa linha em branco; `event:` dá o nome
 * (padrão "message"), linhas `data:` se juntam com "\n" e linhas que começam com ":" são
 * comentários (o keepalive do servidor).
 */
export function createSseParser() {
  let buffer = '';
  let event = 'message';
  let data: string[] = [];

  function line(text: string, out: RawEvent[]) {
    if (text === '') {
      if (data.length > 0) out.push({ event, data: data.join('\n') });
      event = 'message';
      data = [];
      return;
    }
    if (text.startsWith(':')) return;
    const colon = text.indexOf(':');
    const field = colon === -1 ? text : text.slice(0, colon);
    let value = colon === -1 ? '' : text.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
  }

  return {
    push(chunk: string): RawEvent[] {
      buffer += chunk;
      const out: RawEvent[] = [];
      // Um "\r" no fim pode ser a metade de um "\r\n": a última linha espera o próximo pedaço,
      // senão o "\n" que vem depois viraria uma linha em branco a mais (e cortaria o evento).
      const pendingCr = buffer.endsWith('\r');
      const complete = pendingCr ? buffer.slice(0, -1) : buffer;
      // Uma linha só está completa quando o fim dela chegou; o resto espera o próximo pedaço.
      const lines = complete.split(/\r\n|\r|\n/);
      buffer = (lines.pop() ?? '') + (pendingCr ? '\r' : '');
      for (const text of lines) line(text, out);
      return out;
    },
  };
}

export type TutorEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; stopReason: string; hintsUsed: number }
  | { type: 'error'; code: string; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Valida um evento de `POST /tutor/chat`. Devolve `null` para eventos desconhecidos. */
export function parseTutorEvent(raw: RawEvent): TutorEvent | null {
  let payload: unknown;
  try {
    payload = JSON.parse(raw.data);
  } catch {
    throw new Error('Evento inválido do tutor.');
  }
  if (!isRecord(payload)) throw new Error('Evento inválido do tutor.');
  switch (raw.event) {
    case 'delta':
      if (typeof payload.text === 'string') return { type: 'delta', text: payload.text };
      break;
    case 'done':
      if (typeof payload.stopReason === 'string' && typeof payload.hintsUsed === 'number') {
        return { type: 'done', stopReason: payload.stopReason, hintsUsed: payload.hintsUsed };
      }
      break;
    case 'error':
      if (typeof payload.code === 'string' && typeof payload.message === 'string') {
        return { type: 'error', code: payload.code, message: payload.message };
      }
      break;
    default:
      return null;
  }
  throw new Error(`Evento "${raw.event}" inválido do tutor.`);
}
