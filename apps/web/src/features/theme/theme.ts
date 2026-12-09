// Tema claro/escuro. O tema efetivo fica em `data-theme` no <html>; os tokens do globals.css leem dele.
// Sem escolha salva, segue o sistema (prefers-color-scheme). Depois do primeiro clique, a escolha fica salva.

export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'dsa-dojo:theme';

export function parseTheme(value: unknown): Theme | null {
  return value === 'light' || value === 'dark' ? value : null;
}

/** A escolha salva vence; sem ela, vale o sistema. */
export function resolveTheme(saved: Theme | null, systemDark: boolean): Theme {
  return saved ?? (systemDark ? 'dark' : 'light');
}

export function toggledTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

// Roda no <head>, antes da pintura, para não piscar o tema errado. Repete a lógica de resolveTheme
// em JS puro (não há bundler aqui). Enquanto não há escolha salva, acompanha a troca do sistema.
export const themeScript = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)},d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)");function s(){var t=localStorage.getItem(k);return t==="light"||t==="dark"?t:null}function a(){d.setAttribute("data-theme",s()||(q.matches?"dark":"light"))}a();q.addEventListener("change",function(){if(!s())a()})}catch(e){}})()`;

export function currentTheme(): Theme {
  return parseTheme(document.documentElement.dataset.theme) ?? 'light';
}

export function toggleTheme(): void {
  const next = toggledTheme(currentTheme());
  document.documentElement.dataset.theme = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Sem localStorage (modo privado restrito): o tema troca, só não fica salvo.
  }
}
