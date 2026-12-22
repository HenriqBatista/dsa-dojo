import { describe, expect, it } from 'vitest';
import { createSseParser, parseTutorEvent } from './sse';

describe('createSseParser', () => {
  it('lê eventos com nome e dados', () => {
    const parser = createSseParser();
    expect(parser.push('event: delta\ndata: {"text":"Oi"}\n\nevent: done\ndata: {}\n\n')).toEqual([
      { event: 'delta', data: '{"text":"Oi"}' },
      { event: 'done', data: '{}' },
    ]);
  });

  it('junta pedaços cortados em qualquer ponto', () => {
    const stream = 'event: delta\r\ndata: {"text":"a"}\r\n\r\nevent: delta\r\ndata: {"text":"b"}\r\n\r\n';
    for (let size = 1; size <= 7; size++) {
      const parser = createSseParser();
      const events = [];
      for (let i = 0; i < stream.length; i += size) events.push(...parser.push(stream.slice(i, i + size)));
      expect(events).toEqual([
        { event: 'delta', data: '{"text":"a"}' },
        { event: 'delta', data: '{"text":"b"}' },
      ]);
    }
  });

  it('ignora comentários e usa "message" sem nome', () => {
    const parser = createSseParser();
    expect(parser.push(': ping\n\ndata: x\ndata: y\n\n')).toEqual([{ event: 'message', data: 'x\ny' }]);
  });

  it('não solta um evento incompleto', () => {
    const parser = createSseParser();
    expect(parser.push('event: delta\ndata: {"text":"a"}\n')).toEqual([]);
    expect(parser.push('\n')).toEqual([{ event: 'delta', data: '{"text":"a"}' }]);
  });
});

describe('parseTutorEvent', () => {
  it('lê delta, done e error', () => {
    expect(parseTutorEvent({ event: 'delta', data: '{"text":"Oi"}' })).toEqual({ type: 'delta', text: 'Oi' });
    expect(parseTutorEvent({ event: 'done', data: '{"stopReason":"end_turn","hintsUsed":3}' })).toEqual({
      type: 'done',
      stopReason: 'end_turn',
      hintsUsed: 3,
    });
    expect(parseTutorEvent({ event: 'error', data: '{"code":"TUTOR_UNAVAILABLE","message":"Falhou."}' })).toEqual({
      type: 'error',
      code: 'TUTOR_UNAVAILABLE',
      message: 'Falhou.',
    });
  });

  it('ignora eventos desconhecidos e rejeita payloads inválidos', () => {
    expect(parseTutorEvent({ event: 'ping', data: '{}' })).toBeNull();
    expect(() => parseTutorEvent({ event: 'delta', data: '{"text":1}' })).toThrow();
    expect(() => parseTutorEvent({ event: 'delta', data: 'não é json' })).toThrow();
  });
});
