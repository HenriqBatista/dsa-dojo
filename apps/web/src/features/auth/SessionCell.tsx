'use client';

import { CloudOff, LoaderCircle, LogIn, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useHydrated } from '@/lib/use-hydrated';
import { useLogout, useMe } from './use-session';

const cell = 'flex shrink-0 items-center gap-2 border-l border-rule px-4';
const command = 'font-label text-sm font-semibold uppercase tracking-[0.08em]';

// Célula da faixa do topo, ao lado do tema: "Entrar" sem sessão; o login e "Sair" com sessão.
export function SessionCell() {
  const me = useMe();
  const logout = useLogout();
  // O servidor não sabe da sessão e sempre renderiza o "verificando". Na hidratação, o cache pode já
  // ter a resposta de /auth/me (a página hidrata depois que ela chegou): mostrar antes do fim da
  // hidratação faria o HTML divergir.
  const hydrated = useHydrated();

  if (!hydrated || me.isPending) {
    return (
      <div role="status" className={`${cell} min-w-26 justify-center text-tone-5`}>
        <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" strokeWidth={1.75} />
        <span className="sr-only">Verificando a sessão…</span>
      </div>
    );
  }

  // API fora do ar (ou acordando do cold start): não fingir que a pessoa saiu.
  if (me.isError) {
    return (
      <button
        type="button"
        onClick={() => me.refetch()}
        title="A API não respondeu. Clique para tentar de novo."
        className={`${cell} ${command} text-tone-6 hover:bg-tone-1 hover:text-ink`}
      >
        <CloudOff aria-hidden className="size-3.5" strokeWidth={1.75} />
        <span className="hidden sm:inline">Sem sessão</span>
        <span className="sr-only sm:hidden">Sessão indisponível, tentar de novo</span>
      </button>
    );
  }

  if (!me.data) {
    return (
      <Link href="/login" className={`${cell} ${command} text-ink hover:bg-tone-1`}>
        <LogIn aria-hidden className="size-3.5" strokeWidth={2} />
        Entrar
      </Link>
    );
  }

  const login = me.data.githubLogin;
  return (
    <div className={`${cell} pr-0`}>
      <span className="hidden font-mono text-xs tabular-nums text-ink sm:inline" title={me.data.name ?? undefined}>
        {login}
      </span>
      <button
        type="button"
        onClick={() => {
          if (!logout.isPending) logout.mutate();
        }}
        aria-busy={logout.isPending}
        aria-disabled={logout.isPending}
        aria-label={`Sair da conta ${login}`}
        title={logout.isError ? 'Não deu para sair. Clique para tentar de novo.' : 'Sair da conta'}
        className={`flex h-full items-center gap-2 px-4 ${command} text-tone-6 hover:bg-tone-1 hover:text-ink aria-disabled:cursor-not-allowed`}
      >
        {logout.isPending ? (
          <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" strokeWidth={1.75} />
        ) : (
          <LogOut aria-hidden className="size-3.5" strokeWidth={2} />
        )}
        {logout.isPending ? 'Saindo…' : 'Sair'}
      </button>
    </div>
  );
}
