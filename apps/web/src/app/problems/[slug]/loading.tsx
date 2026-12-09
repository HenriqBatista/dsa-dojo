import { LoaderCircle } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function Loading() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex h-14 shrink-0 items-stretch border-b border-rule">
        <span className="flex items-center px-5 font-label text-[0.9375rem] font-bold uppercase tracking-[0.16em] text-ink sm:px-6">
          DSA Dojo
        </span>
        <div className="ml-auto flex">
          <ThemeToggle />
        </div>
      </div>
      <p className="flex items-center gap-2 px-5 py-8 text-sm text-tone-6 sm:px-6" aria-live="polite">
        <LoaderCircle aria-hidden className="size-4 animate-spin" strokeWidth={1.75} />
        Carregando o problema…
      </p>
    </div>
  );
}
