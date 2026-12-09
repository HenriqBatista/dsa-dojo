'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Lang } from './types';

const storageKey = (slug: string, lang: Lang) => `dsa-dojo:code:${slug}:${lang}`;

// O código de cada linguagem fica salvo no navegador, para não se perder ao recarregar.
export function useLocalCode(slug: string, lang: Lang, starter: string) {
  const [code, setCode] = useState(starter);

  useEffect(() => {
    setCode(window.localStorage.getItem(storageKey(slug, lang)) ?? starter);
  }, [slug, lang, starter]);

  const change = useCallback(
    (value: string) => {
      setCode(value);
      window.localStorage.setItem(storageKey(slug, lang), value);
    },
    [slug, lang],
  );

  const reset = useCallback(() => {
    setCode(starter);
    window.localStorage.removeItem(storageKey(slug, lang));
  }, [slug, lang, starter]);

  // O código salvo é a fonte da verdade (cada mudança é gravada na hora). Quem executa lê daqui, e não
  // do estado do render: um clique durante a hidratação ainda veria o starter no estado.
  const read = useCallback(() => window.localStorage.getItem(storageKey(slug, lang)) ?? starter, [slug, lang, starter]);

  // Põe um código salvo (do Histórico) na linguagem dele; se for a linguagem aberta, aparece na hora.
  const load = useCallback(
    (target: Lang, value: string) => {
      window.localStorage.setItem(storageKey(slug, target), value);
      if (target === lang) setCode(value);
    },
    [slug, lang],
  );

  return { code, change, reset, read, load };
}
