// Markdown mínimo para as respostas do tutor: parágrafos, títulos, listas, blocos ``` e, dentro do
// texto, `código` e **negrito**. O resto fica como texto. Sem biblioteca e sem HTML: o resultado
// vira elementos React (TutorMarkdown.tsx), então nada da resposta é interpretado como marcação.
// Precisa aguentar texto pela metade, porque a resposta chega em streaming.

export type Inline = { type: 'text' | 'code' | 'strong'; text: string };

export type Block =
  | { type: 'paragraph'; lines: Inline[][] }
  | { type: 'heading'; content: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'code'; lang: string; text: string };

const FENCE = /^\s*```\s*([\w+-]*)\s*$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  for (const piece of text.split(INLINE)) {
    if (piece === '') continue;
    if (piece.length > 2 && piece.startsWith('`') && piece.endsWith('`')) {
      parts.push({ type: 'code', text: piece.slice(1, -1) });
    } else if (piece.length > 4 && piece.startsWith('**') && piece.endsWith('**')) {
      parts.push({ type: 'strong', text: piece.slice(2, -2) });
    } else {
      parts.push({ type: 'text', text: piece });
    }
  }
  return parts;
}

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';

    const fence = FENCE.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      // Sem a cerca de fechamento (a resposta ainda está chegando), o bloco vai até o fim.
      while (i < lines.length && !FENCE.test(lines[i] ?? '')) code.push(lines[i++] ?? '');
      i++;
      blocks.push({ type: 'code', lang: fence[1] ?? '', text: code.join('\n') });
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ type: 'heading', content: parseInline(heading[1] ?? '') });
      i++;
      continue;
    }

    const ordered = NUMBERED.test(line);
    if (ordered || BULLET.test(line)) {
      const pattern = ordered ? NUMBERED : BULLET;
      const items: Inline[][] = [];
      let match = pattern.exec(lines[i] ?? '');
      while (match) {
        items.push(parseInline(match[1] ?? ''));
        i++;
        match = i < lines.length ? pattern.exec(lines[i] ?? '') : null;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    const paragraph: Inline[][] = [];
    while (i < lines.length) {
      const next = lines[i] ?? '';
      if (next.trim() === '' || FENCE.test(next) || HEADING.test(next) || BULLET.test(next) || NUMBERED.test(next)) {
        break;
      }
      paragraph.push(parseInline(next.trim()));
      i++;
    }
    blocks.push({ type: 'paragraph', lines: paragraph });
  }
  return blocks;
}
