import { createContext, useContext } from 'react';
import { it, type Locale } from './it';
import { en } from './en';
import type { Lang } from '../lib/types';

/** Every shipped language. Adding one = one new locale file + one line here (and in Lang in lib/types.ts). */
export const LOCALES: Record<Lang, Locale> = { it, en };
export const DEFAULT_LANG: Lang = 'it';
export type { Locale };

export function detectLang(): Lang {
  const nav = (typeof navigator !== 'undefined' ? navigator.language : '').slice(0, 2) as Lang;
  return nav in LOCALES ? nav : DEFAULT_LANG;
}

/** Fill {placeholders}. */
export function fmt(s: string, vars: Record<string, string | number> = {}): string {
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export const LangContext = createContext<Locale>(LOCALES[DEFAULT_LANG]);
export const useT = () => useContext(LangContext);

export function money(amount: number, currency: string, L: Locale): string {
  return new Intl.NumberFormat(L.meta.numberLocale, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
}

export function dateLabel(ts: number | Date, L: Locale, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }): string {
  return new Intl.DateTimeFormat(L.meta.numberLocale, opts).format(ts);
}
