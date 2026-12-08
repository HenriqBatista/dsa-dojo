'use client';

import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';

type HoldOptions = {
  duration: number;
  disabled?: boolean;
  onComplete: () => void;
};

// Segurar para confirmar: mouse, toque longo ou Espaço/Enter mantidos.
// Soltar antes do tempo cancela sem efeito nenhum.
export function useHold({ duration, disabled = false, onComplete }: HoldOptions) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }, []);

  const start = useCallback(() => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      completeRef.current();
    }, duration);
  }, [disabled, duration]);

  useEffect(() => cancel, [cancel]);

  return {
    holding,
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!event.repeat) start();
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === ' ' || event.key === 'Enter') cancel();
      },
      onBlur: cancel,
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    },
  };
}
