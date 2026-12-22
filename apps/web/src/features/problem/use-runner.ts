'use client';

import { preloadPython, type RunRequest, type RunResult, run, type TestCase } from '@dsa-dojo/runner';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getAllTests } from '@/app/problems/[slug]/actions';
import { buildReport, type RunKind, type RunReport } from './run-report';
import type { Lang, ProblemView } from './types';

export type RunnerPhase = 'idle' | 'loading-python' | 'running';

/** Liga a tela ao runner: Rodar (casos visíveis) e Submeter (todos). Uma execução por vez. */
type UseRunnerOptions = {
  /** Chamado depois de cada Submeter que chegou a rodar o código do usuário (não em falha do runner). */
  onSubmitted?: (result: RunResult, code: string, lang: Lang) => void;
};

export function useRunner(problem: ProblemView, lang: Lang, readCode: () => string, options: UseRunnerOptions = {}) {
  const [phase, setPhase] = useState<RunnerPhase>('idle');
  const [running, setRunning] = useState<RunKind | null>(null);
  const [report, setReport] = useState<RunReport | null>(null);
  const busy = useRef(false);
  const pythonReady = useRef(false);
  const { slug, functionName, compare, io } = problem.meta;
  const onSubmitted = useRef(options.onSubmitted);
  onSubmitted.current = options.onSubmitted;

  // O Python leva segundos para carregar: aquece assim que o usuário escolhe a linguagem.
  useEffect(() => {
    setReport(null);
    if (lang !== 'py' || pythonReady.current) return;
    let active = true;
    preloadPython().then((ok) => {
      if (active && ok) pythonReady.current = true;
    });
    return () => {
      active = false;
    };
  }, [lang]);

  const execute = useCallback(
    async (kind: RunKind) => {
      // Ignora pedidos enquanto outra execução está em andamento (clique duplo, atalho repetido).
      if (busy.current) return;
      busy.current = true;
      setRunning(kind);
      setPhase(lang === 'py' && !pythonReady.current ? 'loading-python' : 'running');
      try {
        let cases: TestCase[] = problem.visibleTests;
        if (kind === 'submit') cases = (await getAllTests(slug)) ?? problem.visibleTests;
        if (lang === 'py' && !pythonReady.current) {
          pythonReady.current = await preloadPython();
          setPhase('running');
        }
        const code = readCode();
        const request: RunRequest = { lang, code, functionName: functionName[lang], cases, compare, io };
        const result = await run(request);
        setReport(buildReport(result, kind, lang));
        if (kind === 'submit' && result.status !== 'error') onSubmitted.current?.(result, code, lang);
        // Depois de um timeout ou de uma falha, o Worker de Python é descartado: recarrega em segundo plano.
        if (lang === 'py' && (result.status === 'timeout' || result.status === 'error')) {
          pythonReady.current = false;
          void preloadPython().then((ok) => {
            pythonReady.current = ok;
          });
        }
      } catch (e) {
        setReport(
          buildReport(
            {
              status: 'error',
              error: { message: e instanceof Error ? e.message : 'Falha inesperada' },
              cases: [],
              logs: [],
              durationMs: 0,
            },
            kind,
            lang,
          ),
        );
      } finally {
        busy.current = false;
        setRunning(null);
        setPhase('idle');
      }
    },
    [lang, readCode, slug, functionName, compare, io, problem.visibleTests],
  );

  const runVisible = useCallback(() => execute('run'), [execute]);
  const submit = useCallback(() => execute('submit'), [execute]);

  return { phase, running, report, runVisible, submit };
}
