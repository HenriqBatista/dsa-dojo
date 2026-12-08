export type ReasoningStep = {
  title: string;
  body: string;
};

const stepPattern = /<Step\s+title="([^"]+)"\s*>([\s\S]*?)<\/Step>/g;

// Separa o reasoning.mdx em passos. A tela abre cada passo sob uma tampa,
// então cada um precisa existir isolado, e não como um MDX único.
export function parseReasoning(source: string): ReasoningStep[] {
  return Array.from(source.matchAll(stepPattern), (match) => ({
    title: match[1] ?? '',
    body: (match[2] ?? '').trim(),
  }));
}
