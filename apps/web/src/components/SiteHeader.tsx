import { CalendarClock } from 'lucide-react';
import Link from 'next/link';
import { SessionCell } from '@/features/auth/SessionCell';
import { ThemeToggle } from './ThemeToggle';

// Faixa do topo da página inicial e das trilhas. A tela de problema tem a própria (TopStrip).
export function SiteHeader() {
  return (
    <header className="flex h-14 shrink-0 items-stretch border-b border-rule">
      <Link
        href="/"
        className="flex items-center px-5 font-label text-[0.9375rem] font-bold uppercase tracking-[0.16em] text-ink sm:px-6"
      >
        DSA Dojo
      </Link>
      <div className="ml-auto flex">
        <Link
          href="/review"
          className="flex shrink-0 items-center gap-2 border-l border-rule px-4 font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink hover:bg-tone-1"
        >
          <CalendarClock aria-hidden className="size-3.5" strokeWidth={2} />
          Revisão
        </Link>
        <SessionCell />
        <ThemeToggle />
      </div>
    </header>
  );
}
