import { describe, expect, it } from 'vitest';
import { parseReasoning } from './reasoning';

describe('parseReasoning', () => {
  it('separa os passos na ordem, com título e corpo', () => {
    const source = '<Step title="Entender">\n\nTexto **um**.\n\n</Step>\n\n<Step title="Força bruta">\nDois\n</Step>\n';
    expect(parseReasoning(source)).toEqual([
      { title: 'Entender', body: 'Texto **um**.' },
      { title: 'Força bruta', body: 'Dois' },
    ]);
  });

  it('devolve lista vazia sem passos', () => {
    expect(parseReasoning('# só texto')).toEqual([]);
  });
});
