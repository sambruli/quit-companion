import { describe, expect, it } from 'vitest';
import { LOCALES } from './index';

function shape(o: unknown, path = ''): string[] {
  if (Array.isArray(o)) return [`${path}[]`];
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => shape(v, `${path}.${k}`));
  return [path];
}
function strings(o: unknown): string[] {
  if (typeof o === 'string') return [o];
  if (o && typeof o === 'object') return Object.values(o).flatMap(strings);
  return [];
}

describe('i18n', () => {
  const base = LOCALES.it;
  for (const [lang, L] of Object.entries(LOCALES)) {
    it(`${lang} has exactly the same keys as it`, () => {
      expect(shape(L).sort()).toEqual(shape(base).sort());
    });
    it(`${lang} has no empty strings`, () => {
      for (const s of strings(L)) expect(s.trim().length).toBeGreaterThan(0);
    });
    it(`${lang} keeps placeholders identical (except free-form nudges)`, () => {
      const ph = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
      const walk = (a: unknown, b: unknown, path: string) => {
        if (path.startsWith('.nudges') || Array.isArray(a)) return;
        if (typeof a === 'string') return expect(ph(b as string), path).toBe(ph(a));
        for (const k of Object.keys(a as object)) walk((a as never)[k], (b as never)[k], `${path}.${k}`);
      };
      walk(base, L, '');
    });
  }
});
