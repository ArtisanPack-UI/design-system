/**
 * Translation catalogues (#128). Every built-in string in this package is
 * English and can be replaced through its component's `labels`, `strings`,
 * `translations` or `*Label` option (D-019). A catalogue is the Laravel JSON
 * shape: the English text is the key and the translation is the value, so
 * `lang/en.json` maps each string to itself and a locale file such as
 * `lang/es.json` maps it to Spanish. Placeholders (`{count}`, `:count`) stay
 * as they are in the translation.
 */

/** English text → translated text. */
export type TranslationCatalogue = Readonly<Record<string, string>>;

/** Values `translateStrings` keeps as they are: functions and objects that aren't plain. */
type KeptAsIs =
  | ((...args: never[]) => unknown)
  | Date
  | RegExp
  | Map<unknown, unknown>
  | Set<unknown>
  | Promise<unknown>;

/**
 * `T` with every string widened, for a translated copy of an `as const` table.
 * Functions, dates and other kept values keep their own types.
 */
export type Translated<T> = T extends string
  ? string
  : T extends KeptAsIs
    ? T
    : T extends readonly (infer Item)[]
      ? Translated<Item>[]
      : T extends object
        ? { -readonly [Key in keyof T]: Translated<T[Key]> }
        : T;

const own = (catalogue: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(catalogue, key);

/**
 * `text` from the catalogue, or `text` itself when the catalogue has no
 * translation for it (or an empty one).
 */
export function translateText(text: string, catalogue?: TranslationCatalogue | null): string {
  if (!catalogue || !own(catalogue, text)) return text;
  const translated = catalogue[text];
  return typeof translated === 'string' && translated !== '' ? translated : text;
}

/**
 * A copy of a table of built-in strings, such as `COMBOBOX_LABELS` or
 * `BEHAVIOR_STRINGS`, with every string looked up in the catalogue. Nested
 * tables and arrays are copied the same way; anything else is kept.
 *
 * ```ts
 * import es from '@artisanpack-ui/behavior/lang/es.json';
 * const labels = translateStrings(COMBOBOX_LABELS, { ...es, ...myOverrides });
 * ```
 */
export function translateStrings<T>(
  strings: T,
  catalogue?: TranslationCatalogue | null,
): Translated<T> {
  return translateValue(strings, catalogue) as Translated<T>;
}

function translateValue(value: unknown, catalogue?: TranslationCatalogue | null): unknown {
  if (typeof value === 'string') return translateText(value, catalogue);
  if (Array.isArray(value)) return value.map((item) => translateValue(item, catalogue));
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const copy: Record<string, unknown> = {};
    for (const key of Object.keys(value)) {
      // defineProperty, so a `__proto__` key stays a key and never sets the prototype.
      Object.defineProperty(copy, key, {
        value: translateValue((value as Record<string, unknown>)[key], catalogue),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return copy;
  }
  return value;
}

/**
 * A BCP 47 locale tag `Intl` accepts, or `undefined` when there is none.
 * Laravel writes locales with an underscore (`pt_BR`, `zh_CN`), which `Intl`
 * rejects with a RangeError, so every helper that takes a locale from the app
 * passes it through here first.
 *
 * @param locale - The app's locale, in Laravel (`pt_BR`) or BCP 47 (`pt-BR`) form.
 * @returns The canonical tag (`pt-BR`), or `undefined` for an empty or invalid locale.
 */
export function normalizeLocale(locale: string | null | undefined): string | undefined {
  if (typeof locale !== 'string' || locale.trim() === '') return undefined;
  try {
    return Intl.getCanonicalLocales(locale.trim().replace(/_/g, '-'))[0];
  } catch {
    return undefined;
  }
}

/** CLDR's plural categories, in the order a `|`-separated translation lists them. */
const PLURAL_ORDER: readonly Intl.LDMLPluralRule[] = ['zero', 'one', 'two', 'few', 'many', 'other'];

/** Laravel's explicit range at the start of a segment: `{0}`, `[2,10]`, `[11,*]`. */
const PLURAL_RANGE = /^\s*(?:\{(\d+)\}|\[(\d+|\*)\s*,\s*(\d+|\*)\])\s*/;

/**
 * One plural form of a translated string. A translation may hold several
 * forms separated by `|`, in Laravel's syntax, because the catalogue is
 * keyed by English text and English has only two forms (D-093):
 *
 * - Segments that start with an explicit count or range (`{0} none|[1,9]
 *   a few|[10,*] many`) are matched against `count` first.
 * - Otherwise the segments are the locale's `Intl.PluralRules` categories in
 *   CLDR order (zero, one, two, few, many, other), keeping only those the
 *   locale has: Arabic lists six, Polish four, English two.
 *
 * A string without `|` comes back as it is.
 *
 * @param text - The string, possibly with `|`-separated forms.
 * @param count - The number the form is chosen for.
 * @param locale - BCP 47 or Laravel locale for the plural rules; the host's when unset.
 * @returns The chosen form, without its range prefix.
 */
export function pluralForm(text: string, count: number, locale?: string | null): string {
  if (!text.includes('|')) return text;
  const segments = text.split('|');
  for (const segment of segments) {
    const range = PLURAL_RANGE.exec(segment);
    if (!range) continue;
    const from = range[1] ?? range[2]!;
    const to = range[1] ?? range[3]!;
    if ((from === '*' || count >= Number(from)) && (to === '*' || count <= Number(to))) {
      return segment.slice(range[0].length);
    }
  }
  const forms = segments.map((segment) => segment.replace(PLURAL_RANGE, ''));
  let rules: Intl.PluralRules;
  try {
    rules = new Intl.PluralRules(normalizeLocale(locale));
  } catch {
    rules = new Intl.PluralRules();
  }
  const categories = PLURAL_ORDER.filter((category) =>
    rules.resolvedOptions().pluralCategories.includes(category),
  );
  const index = categories.indexOf(rules.select(count));
  return forms[index] ?? forms[forms.length - 1]!;
}
