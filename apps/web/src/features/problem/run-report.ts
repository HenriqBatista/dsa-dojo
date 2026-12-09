import type { CaseResult, Lang, LogLine, RunError, RunResult } from '@dsa-dojo/runner';

// Transforma o resultado do runner no que o painel de testes mostra. Os casos ocultos
// entram só no placar: nunca a entrada, o esperado, o obtido, a mensagem de erro ou o console.

export type RunKind = 'run' | 'submit';

export type VisibleLens = {
  status: CaseResult['status'];
  got?: unknown;
  error?: RunError;
};

export type HiddenScore = {
  total: number;
  passed: number;
  /** Os que não passaram, numerados entre os ocultos (1-based). */
  failures: { number: number; status: Exclude<CaseResult['status'], 'pass'> }[];
};

export type ConsoleLine = {
  kind: 'header' | 'log' | 'error';
  /** "caso 2", "oculto 3"… */
  prefix?: string;
  text: string;
};

export type RunReport = {
  kind: RunKind;
  lang: Lang;
  status: RunResult['status'];
  /** Uma lente por caso visível, na ordem do enunciado. */
  visible: VisibleLens[];
  /** Só no Submeter. */
  hidden: HiddenScore | null;
  console: ConsoleLine[];
  /** Frase curta para o leitor de tela. */
  summary: string;
  passed: number;
  total: number;
};

const kindNames: Record<RunKind, string> = { run: 'Rodar', submit: 'Submeter' };
const langNames: Record<Lang, string> = { ts: 'TypeScript', py: 'Python' };

export function describeError(error: RunError): string {
  return error.line === undefined ? error.message : `${error.message} (linha ${error.line})`;
}

function logLines(logs: LogLine[], prefix?: string): ConsoleLine[] {
  return logs.map((log) => ({
    kind: log.level === 'error' ? 'error' : 'log',
    text: log.text,
    ...(prefix ? { prefix } : {}),
  }));
}

export function buildReport(result: RunResult, kind: RunKind, lang: Lang): RunReport {
  const visibleCases = result.cases.filter((c) => !c.hidden);
  const hiddenCases = result.cases.filter((c) => c.hidden);
  const passed = result.cases.filter((c) => c.status === 'pass').length;
  const total = result.cases.length;
  const label = `${kindNames[kind]} · ${langNames[lang]}`;

  const visible: VisibleLens[] = visibleCases.map((c) => ({
    status: c.status,
    ...(c.status === 'fail' ? { got: c.got } : {}),
    ...(c.error ? { error: c.error } : {}),
  }));

  const hidden: HiddenScore | null =
    kind === 'submit'
      ? {
          total: hiddenCases.length,
          passed: hiddenCases.filter((c) => c.status === 'pass').length,
          failures: hiddenCases.flatMap((c, i) => (c.status === 'pass' ? [] : [{ number: i + 1, status: c.status }])),
        }
      : null;

  const lines: ConsoleLine[] = [];
  let summary: string;

  if (result.status === 'compile-error' || result.status === 'error') {
    const what = result.status === 'compile-error' ? 'erro de compilação' : 'não foi possível executar';
    lines.push({ kind: 'header', text: `${label} · ${what}` });
    if (result.error) lines.push({ kind: 'error', text: describeError(result.error) });
    lines.push(...logLines(result.logs));
    summary = `${kindNames[kind]}: ${what}${result.error?.line === undefined ? '' : ` na linha ${result.error.line}`}.`;
  } else {
    lines.push({
      kind: 'header',
      text: `${label} · ${passed}/${total} passaram · ${Math.round(result.durationMs)} ms`,
    });
    lines.push(...logLines(result.logs));
    visibleCases.forEach((c, i) => {
      const prefix = `caso ${i + 1}`;
      lines.push(...logLines(c.logs, prefix));
      if (c.status === 'error' && c.error) lines.push({ kind: 'error', prefix, text: describeError(c.error) });
    });
    if (result.status === 'timeout') {
      const stuck = result.cases.find((c) => c.status === 'timeout');
      const where = stuck
        ? stuck.hidden
          ? ` no oculto ${hiddenCases.indexOf(stuck) + 1}`
          : ` no caso ${visibleCases.indexOf(stuck) + 1}`
        : '';
      lines.push({ kind: 'error', text: `Tempo esgotado${where}: os casos seguintes não rodaram.` });
    }
    summary = `${kindNames[kind]}: ${passed} de ${total} casos passaram.`;
  }

  return { kind, lang, status: result.status, visible, hidden, console: lines, summary, passed, total };
}
