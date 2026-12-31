/**
 * SettingsLayout's text and state (#184, G60, D-085): the save bar's state
 * and its line ("2 unsaved changes · 2 to fix"), the leave confirmation's
 * description, the error summary's title and the sentence the page's
 * Announcer reads when the bar first appears. Every stack builds them here
 * (Livewire through a PHP port), so the counts read the same everywhere.
 *
 * Every string is translatable through `strings`. A plural string may add a
 * category suffix for other plural forms (`changesFew`); `{count}` is the
 * number in the locale's digits.
 */
import { normalizeLocale, pluralForm } from '../i18n';

/** The text SettingsLayout shows. Translate it: each stack defaults these through its own catalogue. */
export const SETTINGS_LAYOUT_STRINGS = {
  /** The section navigation's name. */
  navLabel: 'Settings',
  /** The save bar region's name. */
  saveBarLabel: 'Unsaved changes',
  /** The number of unsaved changes. */
  changes: '{count} unsaved changes',
  changesOne: '{count} unsaved change',
  /** The number of errors to fix before saving. */
  errors: '{count} to fix',
  /** The save bar's line with errors: `{changes}` and `{errors}` are the two counts above. */
  status: '{changes} · {errors}',
  /** The save bar's line while saving. */
  saving: 'Saving…',
  /** The save bar's buttons. */
  discard: 'Discard',
  save: 'Save changes',
  /** The error summary's title. */
  errorsTitle: '{count} things to fix before saving',
  errorsTitleOne: '{count} thing to fix before saving',
  /** The leave confirmation. */
  leaveTitle: 'Leave without saving?',
  leaveDescription: '{changes} in {section}.',
  leaveDescriptionPlain: '{changes}.',
  stay: 'Stay',
  discardAndLeave: 'Discard and leave',
  saveAndLeave: 'Save and leave',
  /** Read once, when the save bar appears. */
  announce: '{changes}. Save or discard them with the bar at the bottom of the page.',
  /** A section's badge while it has unsaved changes. */
  changed: 'Changed',
  /** One line of the leave confirmation's list. */
  change: '{label}: {summary}',
} as const;

/** Replacement strings, by name; plural names may add a category suffix (`changesFew`). */
export type SettingsLayoutStrings = Partial<Record<string, string>>;

/** The save bar's state, shown as its `data-state`. */
export type SettingsSaveBarState = 'clean' | 'dirty' | 'invalid' | 'saving';

/** The save bar's states, in the order the docs list them. */
export const SETTINGS_SAVE_BAR_STATES: readonly SettingsSaveBarState[] = Object.freeze([
  'clean',
  'dirty',
  'invalid',
  'saving',
]);

/** One unsaved change, for the leave confirmation's list: "Video tracking: off". */
export interface SettingsChange {
  /** A stable id, for keys. */
  id?: string;
  /** What changed, such as "Video tracking". */
  label: string;
  /** Its new value or what happened to it, such as "off" or "added ref". */
  summary?: string;
}

/** The counts behind the save bar. */
export interface SettingsCounts {
  /** Unsaved changes: a number, or the list of them. */
  changes?: number | readonly unknown[] | null;
  /** Errors to fix before saving: a number, or the list of them. */
  errors?: number | readonly unknown[] | null;
  /** A save is in flight. */
  saving?: boolean;
}

/** Options for the text helpers. */
export interface SettingsTextOptions extends SettingsCounts {
  /** Overrides for `SETTINGS_LAYOUT_STRINGS`. */
  strings?: SettingsLayoutStrings;
  /** BCP 47 locale for numbers. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
}

const PLURAL_SUFFIX: Record<Intl.LDMLPluralRule, string> = {
  zero: 'Zero',
  one: 'One',
  two: 'Two',
  few: 'Few',
  many: 'Many',
  other: '',
};

/** A locale `Intl` accepts, else `undefined`. */
function safeLocale(locale: string | undefined): string | undefined {
  const tag = normalizeLocale(locale);
  if (!tag) return undefined;
  try {
    return Intl.PluralRules.supportedLocalesOf(tag).length ? tag : undefined;
  } catch {
    return undefined;
  }
}

/** Fills `{name}` placeholders; an unknown one is left as written. */
function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? (values[name] ?? match) : match,
  );
}

/** A count from a number or a list: whole and not negative, else 0. */
export function settingsCount(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'string' && value.trim() !== '') value = Number(value);
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** A string by name, the caller's first, then the built-in one. */
export function settingsLayoutString(
  strings: SettingsLayoutStrings | undefined,
  name: string,
): string {
  const own = strings?.[name];
  if (typeof own === 'string' && own !== '') return own;
  return (SETTINGS_LAYOUT_STRINGS as Record<string, string>)[name] ?? '';
}

/** A plural string: `name` plus the count's category suffix, else `name`; `{count}` filled. */
export function settingsLayoutPlural(
  strings: SettingsLayoutStrings | undefined,
  name: string,
  count: number,
  locale?: string,
  pluralLocale?: string,
): string {
  const loc = safeLocale(locale);
  const language = safeLocale(pluralLocale) ?? loc;
  const suffix = PLURAL_SUFFIX[new Intl.PluralRules(language).select(count)];
  const own = suffix ? strings?.[name + suffix] : undefined;
  const builtIn = suffix
    ? (SETTINGS_LAYOUT_STRINGS as Record<string, string>)[name + suffix]
    : undefined;
  // The caller's own forms win over the built-in English ones; an English `One` never shadows a translated base.
  const text =
    typeof own === 'string' && own !== ''
      ? own
      : typeof strings?.[name] === 'string' && strings[name] !== ''
        ? (strings[name] as string)
        : (builtIn ?? settingsLayoutString(strings, name));
  return fill(pluralForm(text, count, language), {
    count: new Intl.NumberFormat(loc).format(count),
  });
}

/**
 * The save bar's state: `saving` while a save is in flight and something is
 * unsaved, `invalid` with changes and errors, `dirty` with changes, else
 * `clean` (the bar is hidden).
 */
export function settingsSaveBarState(counts: SettingsCounts = {}): SettingsSaveBarState {
  const changes = settingsCount(counts.changes);
  if (changes === 0) return 'clean';
  if (counts.saving === true) return 'saving';
  return settingsCount(counts.errors) > 0 ? 'invalid' : 'dirty';
}

/** "2 unsaved changes", or '' with none. */
export function settingsChangesText(options: SettingsTextOptions = {}): string {
  const changes = settingsCount(options.changes);
  return changes
    ? settingsLayoutPlural(
        options.strings,
        'changes',
        changes,
        options.locale,
        options.pluralLocale,
      )
    : '';
}

/**
 * The save bar's line: "Saving…" while saving, "2 unsaved changes · 2 to
 * fix" with errors, "2 unsaved changes" without, '' when clean.
 */
export function settingsSaveBarStatus(options: SettingsTextOptions = {}): string {
  const state = settingsSaveBarState(options);
  if (state === 'clean') return '';
  if (state === 'saving') return settingsLayoutString(options.strings, 'saving');
  const changes = settingsChangesText(options);
  if (state === 'dirty') return changes;
  const errors = settingsLayoutPlural(
    options.strings,
    'errors',
    settingsCount(options.errors),
    options.locale,
    options.pluralLocale,
  );
  return fill(settingsLayoutString(options.strings, 'status'), { changes, errors });
}

/** The error summary's title, "2 things to fix before saving", or '' with none. */
export function settingsErrorsTitle(options: SettingsTextOptions = {}): string {
  const errors = settingsCount(options.errors);
  return errors
    ? settingsLayoutPlural(
        options.strings,
        'errorsTitle',
        errors,
        options.locale,
        options.pluralLocale,
      )
    : '';
}

/**
 * The leave confirmation's description: "2 unsaved changes in What gets
 * tracked." With no section, "2 unsaved changes."
 */
export function settingsLeaveDescription(
  options: SettingsTextOptions & { section?: string | null } = {},
): string {
  const changes = settingsChangesText(options);
  if (!changes) return '';
  const section = typeof options.section === 'string' ? options.section.trim() : '';
  return section
    ? fill(settingsLayoutString(options.strings, 'leaveDescription'), { changes, section })
    : fill(settingsLayoutString(options.strings, 'leaveDescriptionPlain'), { changes });
}

/** The sentence read once when the save bar appears, or '' when clean. */
export function settingsAnnouncement(options: SettingsTextOptions = {}): string {
  const changes = settingsChangesText(options);
  return changes ? fill(settingsLayoutString(options.strings, 'announce'), { changes }) : '';
}

/** One change as a line of the leave confirmation's list: "Video tracking: off". */
export function settingsChangeText(
  change: SettingsChange,
  strings?: SettingsLayoutStrings,
): string {
  const label = typeof change?.label === 'string' ? change.label.trim() : '';
  const summary = typeof change?.summary === 'string' ? change.summary.trim() : '';
  return label && summary
    ? fill(settingsLayoutString(strings, 'change'), { label, summary })
    : label || summary;
}
