import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * `false` no servidor e no render da hidratação; `true` depois. Serve para o que o servidor não
 * sabe (a sessão, por exemplo): o primeiro render do cliente precisa bater com o HTML do servidor,
 * mesmo que o cache do TanStack Query já tenha a resposta nesse momento.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
