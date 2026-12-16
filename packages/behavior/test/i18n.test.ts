import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  BEHAVIOR_STRINGS,
  COMBOBOX_LABELS,
  behaviorStringKeys,
  normalizeLocale,
  translateStrings,
  translateText,
} from '../src/index';

const langDir = join(__dirname, '../lang');
const readCatalogue = (file: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(langDir, file), 'utf8')) as Record<string, unknown>;

const has = (catalogue: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(catalogue, key);

/** `{name}` and Laravel-style `:name` placeholders, sorted. */
const placeholders = (text: string): string =>
  [...text.matchAll(/\{(\w+)\}|(?<![\w:]):([a-zA-Z]\w*)/g)]
    .map((match) => match[1] ?? `:${match[2]}`)
    .sort()
    .join(',');

// `npm run i18n:extract` rewrites lang/en.json from BEHAVIOR_STRINGS (#128).
if (process.env.I18N_EXTRACT) {
  const keys = behaviorStringKeys();
  writeFileSync(
    join(langDir, 'en.json'),
    JSON.stringify(Object.fromEntries(keys.map((key) => [key, key])), null, 2) + '\n',
  );
}

describe('lang/en.json', () => {
  const en = readCatalogue('en.json');

  it('has every built-in string, each mapped to itself, and nothing else', () => {
    // Out of date? Run `npm run i18n:extract --workspace @artisanpack-ui/behavior`.
    expect(Object.keys(en)).toEqual(behaviorStringKeys());
    for (const [key, value] of Object.entries(en)) expect(value).toBe(key);
  });

  it('leaves out key bindings and strings with no text of their own', () => {
    expect(en).not.toHaveProperty('mod+k');
    expect(en).not.toHaveProperty('—');
    expect(en).toHaveProperty('Search…');
    expect(en).toHaveProperty('+{count} more');
  });
});

describe('lang/', () => {
  it('ships a catalogue for every supported locale (#129–#136)', () => {
    const locales = readdirSync(langDir)
      .filter((file) => file.endsWith('.json'))
      .map((file) => file.replace(/\.json$/, ''))
      .sort();
    expect(locales).toEqual(['ar', 'de', 'en', 'es', 'fr', 'it', 'ja', 'pt_BR', 'zh_CN']);
  });
});

describe.each(readdirSync(langDir).filter((file) => file.endsWith('.json') && file !== 'en.json'))(
  'lang/%s',
  (file) => {
    const en = readCatalogue('en.json');
    const locale = readCatalogue(file);

    it('has every key in en.json and no others', () => {
      expect(Object.keys(en).filter((key) => !has(locale, key))).toEqual([]);
      expect(Object.keys(locale).filter((key) => !has(en, key))).toEqual([]);
    });

    it('translates every key, keeping its placeholders', () => {
      for (const [key, value] of Object.entries(locale)) {
        expect(typeof value === 'string' && value.trim() !== '', key).toBe(true);
        expect(placeholders(String(value)), key).toBe(placeholders(key));
      }
    });
  },
);

describe('translateText', () => {
  it('returns the translation, or the English when there is none', () => {
    const catalogue = { Clear: 'Borrar', Empty: '' };
    expect(translateText('Clear', catalogue)).toBe('Borrar');
    expect(translateText('Loading…', catalogue)).toBe('Loading…');
    expect(translateText('Empty', catalogue)).toBe('Empty');
    expect(translateText('Clear', null)).toBe('Clear');
  });

  it('only reads the catalogue’s own keys', () => {
    expect(translateText('toString', {})).toBe('toString');
    expect(translateText('__proto__', JSON.parse('{"__proto__": "x"}'))).toBe('x');
  });
});

describe('translateStrings', () => {
  it('translates a table, keeping its keys and the strings it has no translation for', () => {
    const labels = translateStrings(COMBOBOX_LABELS, {
      Clear: 'Borrar',
      'Remove {label}': 'Quitar {label}',
    });
    expect(labels).toEqual({ ...COMBOBOX_LABELS, clear: 'Borrar', remove: 'Quitar {label}' });
    expect(COMBOBOX_LABELS.clear).toBe('Clear');
  });

  it('translates nested tables and arrays, and keeps other values', () => {
    const translated = translateStrings(
      { operators: { is: 'is' }, list: ['is', 3], on: true, at: new Date(0) },
      { is: 'es' },
    );
    expect(translated.operators.is).toBe('es');
    expect(translated.list).toEqual(['es', 3]);
    expect(translated.on).toBe(true);
    expect(translated.at).toBeInstanceOf(Date);
  });

  it('keeps the types of functions and dates, and widens strings', () => {
    const translated = translateStrings(
      { label: 'Clear', at: new Date(0), format: (count: number) => `${count}` } as const,
      {},
    );
    expectTypeOf(translated.label).toEqualTypeOf<string>();
    expectTypeOf(translated.at).toEqualTypeOf<Date>();
    expectTypeOf(translated.format).toEqualTypeOf<(count: number) => string>();
    expect(translated.at.getTime()).toBe(0);
    expect(translated.format(2)).toBe('2');
  });

  it('keeps a `__proto__` key as a key, without touching the prototype', () => {
    const translated = translateStrings(JSON.parse('{"__proto__": {"x": "is"}}'), {
      is: 'es',
    }) as Record<string, unknown>;
    expect(Object.getPrototypeOf(translated)).toBe(Object.prototype);
    expect(Object.getOwnPropertyDescriptor(translated, '__proto__')?.value).toEqual({ x: 'es' });
  });

  it('translates the whole registry, so a locale covers every component', () => {
    const catalogue = Object.fromEntries(behaviorStringKeys().map((key) => [key, `[${key}]`]));
    const translated = translateStrings(BEHAVIOR_STRINGS, catalogue);
    expect(translated.toast.close).toBe('[Dismiss notification]');
    expect(translated.conditions.operators.contains).toBe('[contains]');
    expect(translated.number.missing).toBe('—');
  });
});

describe('normalizeLocale', () => {
  it('turns Laravel locales into BCP 47 tags', () => {
    expect(normalizeLocale('pt_BR')).toBe('pt-BR');
    expect(normalizeLocale('zh_CN')).toBe('zh-CN');
    expect(normalizeLocale(' de ')).toBe('de');
  });

  it('returns undefined for empty or invalid locales', () => {
    expect(normalizeLocale(undefined)).toBeUndefined();
    expect(normalizeLocale(null)).toBeUndefined();
    expect(normalizeLocale('')).toBeUndefined();
    expect(normalizeLocale('not a locale!')).toBeUndefined();
  });
});
