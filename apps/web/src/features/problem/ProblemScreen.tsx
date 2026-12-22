'use client';

import { Monitor, RotateCcw } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useMe } from '@/features/auth/use-session';
import { CodeEditor } from '@/features/editor/CodeEditor';
import { TutorDrawer } from '@/features/tutor/TutorDrawer';
import { useTutorChat } from '@/features/tutor/use-tutor-chat';
import { NextGuardDock } from './NextGuardDock';
import { ProcedureCard } from './ProcedureCard';
import { progressInView } from './progress-store';
import { StepRail } from './StepRail';
import { TestPanel } from './TestPanel';
import { TopStrip } from './TopStrip';
import { type Lang, langNames, type ProblemView, type RenderedStep } from './types';
import { useHold } from './use-hold';
import { useLocalCode } from './use-local-code';
import { useMediaQuery } from './use-media-query';
import { useProblemProgress } from './use-problem-progress';
import { useRunner } from './use-runner';

type ProblemScreenProps = {
  problem: ProblemView;
  statement: ReactNode;
  /** O MDX cru do enunciado, para o contexto do tutor. */
  statementSource: string;
  steps: RenderedStep[];
};

export function ProblemScreen({ problem, statement, statementSource, steps }: ProblemScreenProps) {
  const { slug } = problem.meta;
  const { progress: stored, openStep, openSolution, recordSubmission } = useProblemProgress(slug);
  // Na revisão vencida, o que foi aberto antes do vencimento aparece fechado: reabrir conta como ajuda.
  const progress = stored && progressInView(stored);
  const [lang, setLang] = useState<Lang>('ts');
  const { code, change, reset, read, load } = useLocalCode(slug, lang, problem.starters[lang]);
  // O editor só existe no desktop; no celular a tela é para ler e pensar.
  const isDesktop = useMediaQuery('(min-width: 64rem)');
  const openedCount = Object.keys(progress?.openedSteps ?? {}).length;
  const runner = useRunner(problem, lang, read, {
    onSubmitted: (result, submittedCode, submittedLang) => {
      if (result.status === 'error') return;
      recordSubmission({
        lang: submittedLang,
        status: result.status,
        passed: result.cases.filter((c) => c.status === 'pass').length,
        total: result.cases.length,
        code: submittedCode,
        durationMs: result.durationMs,
      });
    },
  });
  const submissions = progress?.submissions ?? [];

  // O tutor exige login; enquanto `/auth/me` não responde, a gaveta espera.
  const me = useMe();
  const loggedIn = me.isPending ? null : me.data != null;
  const [tutorOpen, setTutorOpen] = useState(false);
  // Quem tinha o foco ao abrir a gaveta (o editor, um botão) recebe ele de volta ao fechar.
  const returnFocus = useRef<HTMLElement | null>(null);
  const tutor = useTutorChat({
    slug,
    enabled: loggedIn === true,
    readContext: () => ({
      slug,
      title: problem.meta.title,
      statement: statementSource,
      steps: steps.map((step) => step.source),
      openedIndices: Object.keys(progress?.openedSteps ?? {}).map(Number),
      lang,
      code: read(),
      report: runner.report,
    }),
  });

  const closeTutor = useCallback(() => {
    setTutorOpen(false);
    const target = returnFocus.current;
    returnFocus.current = null;
    // Depois do render que tira a gaveta: o foco não pode ficar num elemento que sumiu.
    requestAnimationFrame(() => {
      if (target?.isConnected) target.focus();
    });
  }, []);
  const toggleTutor = useCallback(() => {
    if (tutorOpen) {
      closeTutor();
      return;
    }
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setTutorOpen(true);
  }, [tutorOpen, closeTutor]);

  // Carregar uma tentativa do Histórico: troca para a linguagem dela e põe o código no editor.
  const loadSubmission = useCallback(
    (target: Lang, value: string) => {
      load(target, value);
      setLang(target);
    },
    [load],
  );
  const { runVisible, submit } = runner;

  // Os mesmos atalhos do editor, fora dele (o Monaco trata os dele e não deixa o evento subir).
  // Ctrl+I (tutor) vale em qualquer largura; Rodar e Submeter, só onde há editor.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.defaultPrevented) return;
      if (event.key.toLowerCase() === 'i' && !event.shiftKey) {
        event.preventDefault();
        toggleTutor();
        return;
      }
      if (event.key !== 'Enter' || !isDesktop) return;
      event.preventDefault();
      if (event.shiftKey) submit();
      else runVisible();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesktop, runVisible, submit, toggleTutor]);

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-clip">
      <TopStrip
        pattern={problem.meta.pattern}
        patternName={problem.patternName}
        title={problem.meta.title}
        startedAt={progress?.startedAt ?? null}
        openedSteps={openedCount}
        totalSteps={steps.length}
        solutionOpened={(progress?.solutionOpenedAt ?? null) !== null}
        hintsUsed={progress?.hintsUsed ?? 0}
        attempts={submissions.length}
        solved={(progress?.solvedAt ?? null) !== null}
        phase={runner.phase}
        running={runner.running}
        onRun={runVisible}
        onSubmit={submit}
        tutorOpen={tutorOpen}
        onToggleTutor={toggleTutor}
      />

      {/* Com a gaveta aberta: a partir de 80rem ela vira a terceira coluna; abaixo disso, fica por cima. */}
      <div
        className={`flex-1 lg:grid lg:min-h-0 lg:grid-cols-[minmax(27rem,33rem)_1fr] lg:grid-rows-[minmax(0,1fr)] ${
          tutorOpen ? 'xl:grid-cols-[minmax(27rem,33rem)_1fr_24rem]' : ''
        }`}
      >
        <div
          data-card-column
          className="lg:grid lg:grid-cols-[3.25rem_minmax(0,1fr)] lg:overflow-y-auto lg:border-r lg:border-rule"
        >
          <StepRail titles={steps.map((step) => step.title)} progress={progress} />
          <div className="mx-auto max-w-[44rem] lg:mx-0 lg:max-w-none lg:border-l lg:border-rule">
            <ProcedureCard
              problem={problem}
              statement={statement}
              steps={steps}
              progress={progress}
              lang={lang}
              onLangChange={setLang}
              onOpenStep={openStep}
              onOpenSolution={openSolution}
            />
            <MobileBench code={code} />
            <NextGuardDock titles={steps.map((step) => step.title)} progress={progress} onOpenStep={openStep} />
          </div>
        </div>

        {isDesktop && (
          <section aria-label="Bancada" className="flex min-h-0 min-w-0 flex-col">
            <div className="flex h-11 shrink-0 items-stretch border-b border-rule">
              <fieldset className="flex items-stretch">
                <legend className="sr-only">Linguagem</legend>
                {(['ts', 'py'] as const).map((option) => (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center border-r border-rule px-4 font-label text-sm font-semibold uppercase tracking-[0.08em] has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ink ${
                      lang === option ? 'bg-ink text-paper' : 'text-tone-6 hover:bg-tone-1 hover:text-ink'
                    }`}
                  >
                    <input
                      type="radio"
                      name="lang"
                      value={option}
                      checked={lang === option}
                      onChange={() => setLang(option)}
                      className="sr-only"
                    />
                    {langNames[option]}
                  </label>
                ))}
              </fieldset>
              <span className="flex items-center px-4 font-mono text-xs text-tone-5">
                {slug}.{lang}
              </span>
              <ResetButton langName={langNames[lang]} onReset={reset} />
            </div>
            <div className="min-h-0 flex-1">
              <CodeEditor
                lang={lang}
                value={code}
                onChange={change}
                label={`Editor de ${langNames[lang]} para ${problem.meta.title}`}
                onRun={runVisible}
                onSubmit={submit}
                onToggleTutor={toggleTutor}
                helpers={problem.meta.helpers}
              />
            </div>
            <TestPanel
              problem={problem}
              report={runner.report}
              running={runner.running}
              phase={runner.phase}
              submissions={submissions}
              totalSteps={steps.length}
              onLoadSubmission={loadSubmission}
            />
          </section>
        )}

        {tutorOpen && (
          <TutorDrawer
            loggedIn={loggedIn}
            messages={tutor.messages}
            loadingHistory={tutor.loadingHistory}
            historyFailed={tutor.historyFailed}
            pending={tutor.pending}
            failure={tutor.failure}
            onSend={tutor.send}
            onClose={closeTutor}
          />
        )}
      </div>
    </div>
  );
}

// No celular: o código aparece para leitura, sem editor.
function MobileBench({ code }: { code: string }) {
  return (
    <section aria-labelledby="bench-title" className="px-5 py-6 sm:px-6 lg:hidden">
      <h2 id="bench-title" className="font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink">
        Seu código
      </h2>
      <p className="mt-2 flex gap-2 text-sm text-tone-6">
        <Monitor aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />O editor fica no computador. Aqui
        você lê e pensa; para resolver, abra este problema numa tela maior.
      </p>
      <pre className="mt-4 whitespace-pre-wrap break-words border border-rule bg-tone-1 p-3.5 font-mono text-[0.8125rem] leading-relaxed text-ink">
        <code>{code}</code>
      </pre>
    </section>
  );
}

// Apagar o código usa o mesmo gesto das tampas: segurar para confirmar.
function ResetButton({ langName, onReset }: { langName: string; onReset: () => void }) {
  const { holding, handlers } = useHold({ duration: 700, onComplete: onReset });
  return (
    <button
      type="button"
      {...handlers}
      title={`Segure para voltar ao código inicial. O que você escreveu em ${langName} será apagado.`}
      aria-label={`Segure para voltar ao código inicial de ${langName}. O que você escreveu será apagado.`}
      className="relative ml-auto flex touch-none select-none items-center gap-1.5 overflow-hidden border-l border-rule px-4 text-sm text-tone-6 hover:bg-tone-1 hover:text-ink"
      style={{ ['--hold' as string]: '700ms' }}
    >
      <RotateCcw aria-hidden className="size-3.5" strokeWidth={1.75} />
      Segure para restaurar
      <span
        aria-hidden
        className={`absolute inset-0 flex items-center justify-center gap-1.5 bg-ink text-paper ${
          holding ? 'animate-[guard-arm_var(--hold)_linear_forwards]' : 'hidden'
        }`}
      >
        <RotateCcw className="size-3.5" strokeWidth={1.75} />
        Segure para restaurar
      </span>
    </button>
  );
}
