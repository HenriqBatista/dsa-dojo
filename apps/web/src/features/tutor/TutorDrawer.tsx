'use client';

import { CircleAlert, CornerDownLeft, LoaderCircle, LogIn, X } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { TutorMarkdown } from './TutorMarkdown';
import { type HistoryMessage, MAX_MESSAGE_LENGTH, type TutorFailure } from './tutor-api';
import type { PendingTurn } from './use-tutor-chat';

export const TUTOR_DRAWER_ID = 'tutor-drawer';

type TutorDrawerProps = {
  /** `null` enquanto não se sabe se há login. */
  loggedIn: boolean | null;
  messages: HistoryMessage[];
  loadingHistory: boolean;
  historyFailed: boolean;
  pending: PendingTurn | null;
  failure: TutorFailure | null;
  onSend: (question: string) => Promise<boolean>;
  onClose: () => void;
};

const labelClass = 'font-label text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-tone-5';

function formatRetry(at: number): string {
  const date = new Date(at);
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === new Date().toDateString()) return `às ${time}`;
  return `em ${date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${time}`;
}

function failureText(failure: TutorFailure): string {
  switch (failure.kind) {
    case 'login':
      return 'Sua sessão expirou. Entre de novo para conversar com o tutor.';
    case 'unconfigured':
      return 'Tutor indisponível: a API está sem a chave do provedor de IA.';
    case 'limit':
      return failure.retryAt === null
        ? 'Você atingiu o limite de uso do tutor. Tente de novo mais tarde.'
        : `Você atingiu o limite de uso do tutor. Tente de novo ${formatRetry(failure.retryAt)}.`;
    case 'unavailable':
      return failure.message;
  }
}

function Waiting({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-2 text-sm text-tone-6" aria-live="polite">
      <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" strokeWidth={1.75} />
      {children}
    </p>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2 border border-rule bg-tone-1 px-3 py-2.5 text-sm text-ink">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-tone-6" strokeWidth={1.75} />
      <div>{children}</div>
    </div>
  );
}

function Turn({ author, children }: { author: HistoryMessage['role']; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1.5">
      <span className={labelClass}>{author === 'user' ? 'Você' : 'Tutor'}</span>
      {children}
    </li>
  );
}

function Question({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words border border-rule bg-tone-1 px-3 py-2 text-[0.9375rem] text-ink">
      {text}
    </p>
  );
}

// Gaveta do tutor: painel lateral não modal. O resto da tela continua usável com ela aberta.
export function TutorDrawer({
  loggedIn,
  messages,
  loadingHistory,
  historyFailed,
  pending,
  failure,
  onSend,
  onClose,
}: TutorDrawerProps) {
  const panel = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const busy = pending !== null;

  // Ao abrir, o foco vai para a pergunta (ou para a gaveta, se ainda não dá para perguntar). Quando
  // a sessão se confirma depois de aberta, o campo aparece e recebe o foco.
  // biome-ignore lint/correctness/useExhaustiveDependencies: o campo só existe depois do login confirmado.
  useEffect(() => {
    if (field.current) field.current.focus();
    else panel.current?.focus();
  }, [loggedIn]);

  // A conversa desce até o fim quando chega mensagem ou mais um pedaço da resposta.
  const lastLength = pending?.answer.length ?? 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a rolagem segue o tamanho da conversa.
  useEffect(() => {
    const element = scroller.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, lastLength, busy]);

  const send = async () => {
    const question = draft.trim();
    if (!question || busy) return;
    setDraft('');
    setAnnouncement('');
    const answered = await onSend(question);
    // Sem resposta, a pergunta volta para o campo: dá para tentar de novo sem redigitar.
    if (!answered) setDraft((current) => current || question);
    else setAnnouncement('O tutor respondeu.');
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send();
  };

  const onFieldKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <aside
      ref={panel}
      id={TUTOR_DRAWER_ID}
      aria-labelledby="tutor-title"
      tabIndex={-1}
      onKeyDown={onPanelKeyDown}
      className="fixed inset-x-0 top-14 bottom-0 z-30 flex flex-col bg-paper outline-none lg:left-auto lg:w-[24rem] lg:border-l lg:border-rule xl:static xl:z-auto xl:w-auto xl:min-h-0"
    >
      <div className="flex h-11 shrink-0 items-stretch border-b border-rule">
        <h2
          id="tutor-title"
          className="flex items-center px-4 font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink"
        >
          Tutor
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar o tutor"
          title="Fechar o tutor (Esc ou Ctrl+I)"
          className="ml-auto flex w-11 items-center justify-center border-l border-rule text-tone-6 hover:bg-tone-1 hover:text-ink"
        >
          <X aria-hidden className="size-4" strokeWidth={2} />
        </button>
      </div>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {loggedIn === null ? (
          <Waiting>Verificando a sessão…</Waiting>
        ) : !loggedIn ? (
          <div className="flex flex-col gap-3 text-sm text-tone-7">
            <p>
              O tutor responde com perguntas e dicas, sem entregar a solução. Para conversar com ele, entre com a sua
              conta: as conversas ficam guardadas nela.
            </p>
            <Link
              href="/login"
              className="flex h-9 w-fit items-center gap-1.5 bg-ink px-3 font-label text-sm font-semibold uppercase tracking-[0.08em] text-paper hover:bg-tone-7"
            >
              <LogIn aria-hidden className="size-3.5" strokeWidth={2} />
              Entrar
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {loadingHistory ? (
              <Waiting>Carregando a conversa…</Waiting>
            ) : (
              messages.length === 0 &&
              !pending && (
                <p className="text-sm text-tone-6">
                  Travou? Conte onde. O tutor vê o enunciado, os passos que você abriu, o seu código e o último
                  resultado dos testes, e responde com perguntas e dicas, sem entregar a solução.
                </p>
              )
            )}
            {historyFailed && <Notice>Não foi possível carregar a conversa anterior.</Notice>}
            {(messages.length > 0 || pending) && (
              <ol aria-label="Conversa com o tutor" className="flex flex-col gap-5">
                {messages.map((message) => (
                  <Turn key={`${message.createdAt}-${message.role}`} author={message.role}>
                    {message.role === 'user' ? (
                      <Question text={message.content} />
                    ) : (
                      <TutorMarkdown source={message.content} />
                    )}
                  </Turn>
                ))}
                {pending && (
                  <>
                    <Turn author="user">
                      <Question text={pending.question} />
                    </Turn>
                    <Turn author="assistant">
                      <div aria-busy="true">
                        {pending.answer ? (
                          <TutorMarkdown source={pending.answer} />
                        ) : (
                          <Waiting>O tutor está pensando…</Waiting>
                        )}
                      </div>
                    </Turn>
                  </>
                )}
              </ol>
            )}
            {failure && (
              <Notice>
                {failureText(failure)}
                {failure.kind === 'login' && (
                  <>
                    {' '}
                    <Link href="/login" className="font-medium underline underline-offset-2">
                      Entrar
                    </Link>
                  </>
                )}
              </Notice>
            )}
          </div>
        )}
        {/* Só a resposta pronta é anunciada: ler cada pedaço do streaming seria ruído. */}
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>

      {loggedIn && (
        <form onSubmit={onSubmit} className="shrink-0 border-t border-rule p-4">
          <label htmlFor="tutor-question" className="sr-only">
            Pergunta ao tutor
          </label>
          <textarea
            ref={field}
            id="tutor-question"
            rows={3}
            value={draft}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onFieldKeyDown}
            placeholder="Onde você travou?"
            className="block w-full resize-none border border-rule bg-paper px-3 py-2 text-[0.9375rem] text-ink placeholder:text-tone-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          />
          <div className="mt-2.5 flex items-center gap-3">
            <p className="text-xs text-tone-6">Cada pergunta conta como ajuda usada.</p>
            <button
              type="submit"
              aria-disabled={busy || draft.trim() === ''}
              aria-busy={busy}
              title="Perguntar (Enter; Shift+Enter quebra a linha)"
              className={`ml-auto flex h-9 shrink-0 items-center gap-1.5 bg-ink px-3 font-label text-sm font-semibold uppercase tracking-[0.08em] text-paper hover:bg-tone-7 ${
                busy || draft.trim() === '' ? 'cursor-not-allowed' : ''
              } ${!busy && draft.trim() === '' ? 'opacity-60' : ''}`}
            >
              {busy ? (
                <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" strokeWidth={1.75} />
              ) : (
                <CornerDownLeft aria-hidden className="size-3.5" strokeWidth={2} />
              )}
              {busy ? 'Respondendo…' : 'Perguntar'}
            </button>
          </div>
        </form>
      )}
    </aside>
  );
}
