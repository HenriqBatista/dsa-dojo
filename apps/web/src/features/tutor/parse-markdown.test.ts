import { describe, expect, it } from 'vitest';
import { parseInline, parseMarkdown } from './parse-markdown';

describe('parseInline', () => {
  it('separa código e negrito do texto', () => {
    expect(parseInline('Use um `hash map` e **pense** no par.')).toEqual([
      { type: 'text', text: 'Use um ' },
      { type: 'code', text: 'hash map' },
      { type: 'text', text: ' e ' },
      { type: 'strong', text: 'pense' },
      { type: 'text', text: ' no par.' },
    ]);
  });

  it('deixa como texto o que ainda não fechou', () => {
    expect(parseInline('Olhe o `nums[i')).toEqual([{ type: 'text', text: 'Olhe o `nums[i' }]);
    expect(parseInline('**quase')).toEqual([{ type: 'text', text: '**quase' }]);
  });

  it('trata <tags> como texto', () => {
    expect(parseInline('<script>x</script>')).toEqual([{ type: 'text', text: '<script>x</script>' }]);
  });
});

describe('parseMarkdown', () => {
  it('lê parágrafos, títulos, listas e blocos de código', () => {
    const source = [
      '## Pense assim',
      'Primeira linha',
      'segunda linha.',
      '',
      '- um',
      '- `dois`',
      '',
      '1. primeiro',
      '2) segundo',
      '```ts',
      'const x = 1;',
      '',
      'x++;',
      '```',
      'Fim.',
    ].join('\n');

    expect(parseMarkdown(source)).toEqual([
      { type: 'heading', content: [{ type: 'text', text: 'Pense assim' }] },
      {
        type: 'paragraph',
        lines: [[{ type: 'text', text: 'Primeira linha' }], [{ type: 'text', text: 'segunda linha.' }]],
      },
      { type: 'list', ordered: false, items: [[{ type: 'text', text: 'um' }], [{ type: 'code', text: 'dois' }]] },
      {
        type: 'list',
        ordered: true,
        items: [[{ type: 'text', text: 'primeiro' }], [{ type: 'text', text: 'segundo' }]],
      },
      { type: 'code', lang: 'ts', text: 'const x = 1;\n\nx++;' },
      { type: 'paragraph', lines: [[{ type: 'text', text: 'Fim.' }]] },
    ]);
  });

  it('um bloco de código sem fechamento vai até o fim (resposta em streaming)', () => {
    expect(parseMarkdown('Veja:\n```py\nfor i in')).toEqual([
      { type: 'paragraph', lines: [[{ type: 'text', text: 'Veja:' }]] },
      { type: 'code', lang: 'py', text: 'for i in' },
    ]);
  });

  it('texto vazio não gera blocos', () => {
    expect(parseMarkdown('')).toEqual([]);
    expect(parseMarkdown('\n\n')).toEqual([]);
  });
});
