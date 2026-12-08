import { Check, Minus, X } from 'lucide-react';

export type CaseStatus = 'idle' | 'pass' | 'fail';

const lens = {
  idle: { label: 'Aguardando', Icon: Minus, className: 'border-tone-3 bg-tone-1 text-tone-6' },
  pass: { label: 'Passou', Icon: Check, className: 'border-pass bg-pass-lens text-pass' },
  fail: { label: 'Falhou', Icon: X, className: 'border-fail bg-fail-lens text-fail' },
} as const;

// Lente de anunciador: o resultado nunca depende só da cor, sempre ícone e texto.
export function Annunciator({ status }: { status: CaseStatus }) {
  const { label, Icon, className } = lens[status];
  return (
    <span
      className={`flex h-9 min-w-[7.5rem] shrink-0 items-center justify-center gap-1.5 border px-2 font-label text-xs font-semibold uppercase tracking-[0.12em] ${className}`}
    >
      <Icon aria-hidden className="size-3.5" strokeWidth={2.5} />
      {label}
    </span>
  );
}
