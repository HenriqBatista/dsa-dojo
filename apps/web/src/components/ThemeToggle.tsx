'use client';

import { Moon, Sun } from 'lucide-react';
import { toggleTheme } from '@/features/theme/theme';

// O servidor não sabe o tema: o ícone troca só pelo CSS (variante dark:), sem divergir na hidratação.
export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Alternar tema claro/escuro"
      title="Alternar tema claro/escuro"
      className="flex w-14 shrink-0 items-center justify-center border-l border-rule text-tone-6 hover:bg-tone-1 hover:text-ink"
    >
      <Moon aria-hidden className="size-4 dark:hidden" strokeWidth={1.75} />
      <Sun aria-hidden className="hidden size-4 dark:block" strokeWidth={1.75} />
    </button>
  );
}
