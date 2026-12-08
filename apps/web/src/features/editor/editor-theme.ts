// O Monaco só aceita cores em hex. Em vez de repetir a paleta aqui, o tema é
// lido dos tokens CSS na hora, convertido pelo próprio navegador.
function tokenToHex(token: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context || !raw) return '#000000';
  context.fillStyle = raw;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export const EDITOR_THEME = 'dsa-dojo';

type ThemeData = {
  base: 'vs' | 'vs-dark';
  inherit: boolean;
  rules: { token: string; foreground?: string; fontStyle?: string }[];
  colors: Record<string, string>;
};

export function buildEditorTheme(): ThemeData {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const hex = (token: string) => tokenToHex(token).slice(1);
  const color = (token: string) => tokenToHex(token);

  return {
    base: dark ? 'vs-dark' : 'vs',
    inherit: false,
    rules: [
      { token: '', foreground: hex('--tone-8') },
      { token: 'comment', foreground: hex('--tone-5'), fontStyle: 'italic' },
      { token: 'keyword', foreground: hex('--tone-8'), fontStyle: 'bold' },
      { token: 'string', foreground: hex('--tone-6') },
      { token: 'number', foreground: hex('--tone-7') },
      { token: 'type', foreground: hex('--tone-7') },
      { token: 'delimiter', foreground: hex('--tone-6') },
    ],
    colors: {
      'editor.background': color('--tone-0'),
      'editor.foreground': color('--tone-8'),
      'editorLineNumber.foreground': color('--tone-4'),
      'editorLineNumber.activeForeground': color('--tone-8'),
      'editor.lineHighlightBackground': color('--tone-1'),
      'editor.lineHighlightBorder': color('--tone-1'),
      'editor.selectionBackground': color('--guard'),
      'editor.inactiveSelectionBackground': color('--tone-2'),
      'editorCursor.foreground': color('--tone-8'),
      'editorIndentGuide.background1': color('--tone-2'),
      'editorIndentGuide.activeBackground1': color('--tone-4'),
      // Pares de chaves em tinta neutra: o amarelo e o vermelho são só das tampas.
      ...Object.fromEntries(
        [1, 2, 3, 4, 5, 6].map((level) => [`editorBracketHighlight.foreground${level}`, color('--tone-7')]),
      ),
      'editorBracketHighlight.unexpectedBracket.foreground': color('--fail'),
      'editorBracketMatch.background': color('--tone-2'),
      'editorBracketMatch.border': color('--tone-4'),
      'editorGutter.background': color('--tone-0'),
      'editorWidget.background': color('--tone-1'),
      'editorWidget.border': color('--tone-3'),
      'scrollbarSlider.background': `${color('--tone-4')}66`,
      'scrollbarSlider.hoverBackground': `${color('--tone-5')}88`,
    },
  };
}
