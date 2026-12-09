'use client';

import { LoaderCircle, LogIn, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { type LoginError, loginError } from './login-error';

const steps = [
  { name: 'Entrar com GitHub', answer: 'aqui' },
  { name: 'Autorizar o DSA Dojo', answer: 'no GitHub' },
  { name: 'Voltar aos problemas', answer: 'automático' },
];

const command = 'flex h-9 items-center gap-2 px-3 font-label text-sm font-semibold uppercase tracking-[0.08em]';
const solid = `${command} bg-ink text-paper hover:bg-tone-7`;
const outline = `${command} border border-tone-3 text-ink hover:bg-tone-1`;

function Panel({ error }: { error: LoginError | null }) {
  const [leaving, setLeaving] = useState(false);

  // Voltar do GitHub pelo "Voltar" restaura a página do bfcache: o comando não pode ficar girando.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setLeaving(false);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  // Fora da lista de acesso, tentar de novo não adianta: o comando principal vira "Continuar sem entrar".
  const denied = error?.denied ?? false;

  return (
    <section aria-labelledby="login-title" className="border border-rule">
      <div className="px-5 pt-6 pb-5 sm:px-6">
        <h1
          id="login-title"
          className="font-label text-[2.5rem] leading-none font-semibold tracking-[-0.01em] text-ink"
        >
          Entrada
        </h1>
        <p className="mt-4 text-tone-7">
          Entrar guarda o progresso, a fila de revisão e as conversas com o tutor na sua conta. Sem entrar, tudo
          funciona e o progresso fica só neste navegador.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-6 flex items-start gap-2 border border-fail bg-fail-lens px-3 py-2.5 text-sm text-fail"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" strokeWidth={2.5} />
            {error.message}
          </p>
        )}
      </div>

      <ol className="border-t border-rule">
        {steps.map((step, index) => (
          <li
            key={step.name}
            className="grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-2 border-b border-rule px-5 pt-3.5 pb-3 sm:px-6"
          >
            <span className="font-label text-lg font-semibold tabular-nums text-tone-5">{index + 1}</span>
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink">
                {step.name}
              </span>
              <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />
            </span>
            <span className="font-mono text-xs text-tone-6">{step.answer}</span>
          </li>
        ))}
      </ol>

      <div
        className={`flex flex-wrap items-center gap-3 px-5 py-5 sm:px-6 ${denied ? 'flex-row-reverse justify-end' : ''}`}
      >
        <a href="/api/auth/login" onClick={() => setLeaving(true)} className={denied ? outline : solid}>
          {leaving ? (
            <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" strokeWidth={1.75} />
          ) : (
            <LogIn aria-hidden className="size-3.5" strokeWidth={2} />
          )}
          {leaving ? 'Abrindo o GitHub…' : denied ? 'Tentar de novo' : 'Entrar com GitHub'}
        </a>
        <Link href="/" className={denied ? solid : outline}>
          Continuar sem entrar
        </Link>
        <span aria-live="polite" className="sr-only">
          {leaving ? 'Abrindo o GitHub…' : ''}
        </span>
      </div>
      {!denied && (
        <p className="border-t border-rule px-5 py-3 text-xs text-tone-6 sm:px-6">
          Por enquanto, só os logins de uma lista de acesso conseguem entrar.
        </p>
      )}
    </section>
  );
}

function PanelFromUrl() {
  return <Panel error={loginError(useSearchParams().get('error'))} />;
}

// Cartão de procedimento da entrada. O erro vem da URL (?error=), lido só no cliente.
export function LoginPanel() {
  return (
    <Suspense fallback={<Panel error={null} />}>
      <PanelFromUrl />
    </Suspense>
  );
}
