import { describe, expect, it } from 'vitest';
import { parseTheme, resolveTheme, toggledTheme } from './theme';

describe('parseTheme', () => {
  it('aceita só light e dark', () => {
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('system')).toBeNull();
    expect(parseTheme(null)).toBeNull();
    expect(parseTheme(undefined)).toBeNull();
  });
});

describe('resolveTheme', () => {
  it('a escolha salva vence o sistema', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('sem escolha salva, segue o sistema', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });
});

describe('toggledTheme', () => {
  it('alterna entre claro e escuro', () => {
    expect(toggledTheme('light')).toBe('dark');
    expect(toggledTheme('dark')).toBe('light');
  });
});
