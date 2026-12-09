'use client';

import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSolutions } from '@/app/problems/[slug]/actions';
import { type Lang, langNames } from './types';

type SolutionsBodyProps = {
  slug: string;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
};

// Só monta depois que a tampa de Soluções sobe: é aí que a solução sai do servidor.
export function SolutionsBody({ slug, lang, onLangChange }: SolutionsBodyProps) {
  const [solutions, setSolutions] = useState<Record<Lang, string> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getSolutions(slug)
      .then((result) => {
        if (!active) return;
        if (result) setSolutions(result);
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [slug]);

  if (failed) {
    return (
      <p className="text-sm text-fail">Não foi possível carregar a solução. Recarregue a página e tente de novo.</p>
    );
  }

  if (!solutions) {
    return (
      <p className="flex items-center gap-2 text-sm text-tone-6" aria-live="polite">
        <LoaderCircle aria-hidden className="size-4 animate-spin" strokeWidth={1.75} />
        Carregando a solução…
      </p>
    );
  }

  return (
    <div>
      <div role="tablist" aria-label="Linguagem da solução" className="flex border-b border-rule">
        {(['ts', 'py'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={lang === option}
            onClick={() => onLangChange(option)}
            className={`-mb-px border-b-2 px-3 py-1.5 font-label text-sm font-semibold uppercase tracking-[0.08em] ${
              lang === option ? 'border-ink text-ink' : 'border-transparent text-tone-5 hover:text-tone-7'
            }`}
          >
            {langNames[option]}
          </button>
        ))}
      </div>
      <pre className="mt-3 overflow-x-auto border border-rule bg-tone-1 p-3.5 font-mono text-[0.8125rem] leading-relaxed text-ink">
        <code>{solutions[lang]}</code>
      </pre>
    </div>
  );
}
