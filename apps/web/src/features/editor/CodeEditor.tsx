'use client';

import type { Monaco } from '@monaco-editor/react';
import { LoaderCircle } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import type { Lang } from '@/features/problem/types';
import { buildEditorTheme, EDITOR_THEME } from './editor-theme';

// O Monaco só existe no cliente, e só carrega quando o editor aparece (desktop).
const MonacoEditor = dynamic(() => import('./monaco-setup').then(() => import('@monaco-editor/react')), {
  ssr: false,
  loading: () => <EditorLoading />,
});

function EditorLoading() {
  return (
    <div className="flex h-full items-center justify-center gap-2 text-sm text-tone-6" aria-live="polite">
      <LoaderCircle aria-hidden className="size-4 animate-spin" strokeWidth={1.75} />
      Carregando o editor…
    </div>
  );
}

function editorFont(): string {
  if (typeof window === 'undefined') return 'monospace';
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-jetbrains-mono').trim();
  return family ? `${family}, ui-monospace, monospace` : 'ui-monospace, monospace';
}

const monacoLanguage: Record<Lang, string> = { ts: 'typescript', py: 'python' };

type CodeEditorProps = {
  lang: Lang;
  value: string;
  onChange: (value: string) => void;
  label: string;
  /** Ctrl/Cmd+Enter: rodar os casos visíveis. */
  onRun?: () => void;
  /** Ctrl/Cmd+Shift+Enter: submeter. */
  onSubmit?: () => void;
};

export function CodeEditor({ lang, value, onChange, label, onRun, onSubmit }: CodeEditorProps) {
  const monacoRef = useRef<Monaco | null>(null);
  // O editor não remonta: os atalhos chamam sempre a versão mais recente dos handlers.
  const handlers = useRef({ onRun, onSubmit });
  handlers.current = { onRun, onSubmit };

  // Acompanha a troca de tema claro/escuro (botão ou sistema), que muda o data-theme do <html>.
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const monaco = monacoRef.current;
      if (!monaco) return;
      monaco.editor.defineTheme(EDITOR_THEME, buildEditorTheme());
      monaco.editor.setTheme(EDITOR_THEME);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return (
    <MonacoEditor
      language={monacoLanguage[lang]}
      value={value}
      onChange={(next) => onChange(next ?? '')}
      theme={EDITOR_THEME}
      loading={<EditorLoading />}
      beforeMount={(monaco) => {
        monacoRef.current = monaco;
        monaco.editor.defineTheme(EDITOR_THEME, buildEditorTheme());
      }}
      onMount={(editor, monaco) => {
        // Substituem o Ctrl+Enter padrão do Monaco (inserir linha abaixo).
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => handlers.current.onRun?.());
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () =>
          handlers.current.onSubmit?.(),
        );
      }}
      options={{
        ariaLabel: label,
        fontFamily: editorFont(),
        fontSize: 14,
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'line',
        padding: { top: 16, bottom: 16 },
        tabSize: lang === 'py' ? 4 : 2,
        automaticLayout: true,
        overviewRulerLanes: 0,
        // Sem cores de par de chaves: o amarelo e o vermelho são só das tampas.
        bracketPairColorization: { enabled: false },
        hideCursorInOverviewRuler: true,
        scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
      }}
    />
  );
}
