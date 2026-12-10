import type { Metadata } from 'next';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LoginPanel } from '@/features/auth/LoginPanel';

export const metadata: Metadata = { title: 'Entrar · DSA Dojo' };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-stretch border-b border-rule">
        <Link
          href="/"
          className="flex items-center px-5 font-label text-[0.9375rem] font-bold uppercase tracking-[0.16em] text-ink sm:px-6"
        >
          DSA Dojo
        </Link>
        <div className="ml-auto flex">
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl px-5 py-12 sm:px-6">
        <LoginPanel />
      </main>
    </div>
  );
}
