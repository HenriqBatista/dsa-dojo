import { Ban, Check, LoaderCircle, Minus, Timer, TriangleAlert, X } from 'lucide-react';

export type CaseStatus = 'idle' | 'running' | 'pass' | 'fail' | 'error' | 'timeout' | 'skipped';

const neutral = 'border-tone-3 bg-tone-1 text-tone-6';
const failed = 'border-fail bg-fail-lens text-fail';

// Verde e âmbar só significam resultado: erro e tempo esgotado usam a lente de falha, com outro ícone e texto.
const lens = {
  idle: { label: 'Aguardando', Icon: Minus, className: neutral },
  running: { label: 'Rodando', Icon: LoaderCircle, className: neutral },
  pass: { label: 'Passou', Icon: Check, className: 'border-pass bg-pass-lens text-pass' },
  fail: { label: 'Falhou', Icon: X, className: failed },
  error: { label: 'Erro', Icon: TriangleAlert, className: failed },
  timeout: { label: 'Tempo', Icon: Timer, className: failed },
  skipped: { label: 'Não rodou', Icon: Ban, className: neutral },
} as const;

export const statusLabels: Record<CaseStatus, string> = Object.fromEntries(
  Object.entries(lens).map(([status, { label }]) => [status, label]),
) as Record<CaseStatus, string>;

// Lente de anunciador: o resultado nunca depende só da cor, sempre ícone e texto.
export function Annunciator({ status }: { status: CaseStatus }) {
  const { label, Icon, className } = lens[status];
  return (
    <span
      className={`flex h-9 min-w-[7.5rem] shrink-0 items-center justify-center gap-1.5 border px-2 font-label text-xs font-semibold uppercase tracking-[0.12em] ${className}`}
    >
      <Icon
        aria-hidden
        className={`size-3.5 ${status === 'running' ? 'motion-safe:animate-spin' : ''}`}
        strokeWidth={status === 'running' ? 1.75 : 2.5}
      />
      {label}
    </span>
  );
}
