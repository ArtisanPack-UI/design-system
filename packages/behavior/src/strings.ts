/**
 * Every built-in string table in the package, by component (#128). It's the
 * source `lang/en.json` is generated from, and translating it whole gives
 * each table in a locale:
 *
 * ```ts
 * const strings = translateStrings(BEHAVIOR_STRINGS, catalogue);
 * useCombobox({ labels: strings.combobox, … });
 * ```
 *
 * A new built-in string goes into one of these tables (or a new table added
 * here), never inline, so the catalogue picks it up.
 */

import { CALENDAR_LABELS } from './data/calendar';
import { CHART_STRINGS } from './data/chart';
import { CODE_LABEL } from './data/code';
import { CONDITION_STRINGS } from './data/conditions';
import { DIFF_COUNTS_LABEL, DIFF_EMPTY_LABEL } from './data/diff';
import { EMAIL_STRINGS } from './data/email';
import { EVENT_LOG_STRINGS } from './data/event-log';
import { FUNNEL_CHART_STRINGS } from './data/funnel';
import { GEO_MAP_STRINGS, GEO_US_NAMES } from './data/geo';
import { KBD_LABELS } from './data/kbd';
import { LOCKED_FIELD_STRINGS } from './data/locked-field';
import { MARKDOWN_LABELS } from './data/markdown';
import { NUMBER_STRINGS } from './data/number';
import { REPORT_PAGE_CREDIT } from './data/report-pages';
import { REPORT_STATE_STRINGS } from './data/report-state';
import { SETTINGS_LAYOUT_STRINGS } from './data/settings-layout';
import { SPARKLINE_LABEL } from './data/sparkline';
import { DATE_PICKER_LABELS } from './core/date-picker-options';
import { CODE_EDITOR_TRANSLATIONS } from './form/code-editor';
import { RICH_TEXT_TRANSLATIONS } from './form/rich-text';
import { SIGNATURE_TRANSLATIONS } from './form/signature-pad';
import { THEME_TOGGLE_LABELS } from './theme';
import { CAROUSEL_LABELS } from './widgets/carousel';
import { CLIPBOARD_LABELS } from './widgets/clipboard';
import { COLOR_PICKER_LABELS } from './widgets/color-picker';
import { COMBOBOX_LABELS } from './widgets/combobox';
import { DASHBOARD_GRID_STRINGS } from './widgets/dashboard-grid/controller';
import { DASHBOARD_SIZES } from './widgets/dashboard-grid/layout';
import { DRAG_MESSAGES } from './widgets/drag-and-drop/config';
import { FILTER_CHIP_STRINGS } from './widgets/filter-chip';
import { GLOBAL_BAR_STRINGS } from './widgets/global-bar';
import { IMAGE_LIBRARY_STRINGS } from './widgets/image-library';
import { LIGHTBOX_LABELS } from './widgets/lightbox';
import { LIVE_INDICATOR_STRINGS } from './widgets/live-indicator';
import { OUTLINE_LABELS } from './widgets/outline';
import { SAVE_STATUS_STRINGS } from './widgets/save-status';
import { SPOTLIGHT_DEFAULTS } from './widgets/spotlight';
import { TOAST_LABELS } from './widgets/toast';

// The shortcut is a key binding, not text.
const { shortcut: _shortcut, ...SPOTLIGHT_STRINGS } = SPOTLIGHT_DEFAULTS;

/** Every built-in string table, by component. */
export const BEHAVIOR_STRINGS = {
  calendar: CALENDAR_LABELS,
  carousel: CAROUSEL_LABELS,
  chart: CHART_STRINGS,
  clipboard: CLIPBOARD_LABELS,
  code: { label: CODE_LABEL },
  codeEditor: CODE_EDITOR_TRANSLATIONS,
  colorPicker: COLOR_PICKER_LABELS,
  combobox: COMBOBOX_LABELS,
  conditions: CONDITION_STRINGS,
  dashboardGrid: DASHBOARD_GRID_STRINGS,
  /** The default sizes' labels, by size name. */
  dashboardSizes: Object.fromEntries(DASHBOARD_SIZES.map((size) => [size.name, size.label])),
  datePicker: DATE_PICKER_LABELS,
  diff: { counts: DIFF_COUNTS_LABEL, empty: DIFF_EMPTY_LABEL },
  dragAndDrop: DRAG_MESSAGES,
  email: EMAIL_STRINGS,
  eventLog: EVENT_LOG_STRINGS,
  filterChip: FILTER_CHIP_STRINGS,
  funnel: FUNNEL_CHART_STRINGS,
  geoMap: GEO_MAP_STRINGS,
  /** The `us` layout's state names, by ISO 3166-2 code. */
  geoUsNames: GEO_US_NAMES,
  globalBar: GLOBAL_BAR_STRINGS,
  imageLibrary: IMAGE_LIBRARY_STRINGS,
  kbd: KBD_LABELS,
  lightbox: LIGHTBOX_LABELS,
  liveIndicator: LIVE_INDICATOR_STRINGS,
  lockedField: LOCKED_FIELD_STRINGS,
  markdown: MARKDOWN_LABELS,
  number: NUMBER_STRINGS,
  outline: OUTLINE_LABELS,
  reportPages: { credit: REPORT_PAGE_CREDIT },
  reportState: REPORT_STATE_STRINGS,
  richText: RICH_TEXT_TRANSLATIONS,
  saveStatus: SAVE_STATUS_STRINGS,
  settingsLayout: SETTINGS_LAYOUT_STRINGS,
  signature: SIGNATURE_TRANSLATIONS,
  sparkline: { label: SPARKLINE_LABEL },
  spotlight: SPOTLIGHT_STRINGS,
  themeToggle: THEME_TOGGLE_LABELS,
  toast: TOAST_LABELS,
} as const;

/** A string counts as text when something other than its placeholders is a letter. */
/**
 * A string is translatable when, outside its placeholders, it has a letter,
 * or punctuation a locale writes its own way: `{label}: {url}` (French
 * `{label} : {url}`), a list separator `, ` (Japanese `、`), `+{count}
 * {label}`. Strings that are only placeholders and spaces, or a lone dash
 * or symbol (`—`), are left out.
 */
const hasText = (text: string): boolean => {
  const rest = text.replace(/\{\w+\}/g, '').replace(/(^|[^\w:]):[a-zA-Z]\w*/g, '$1');
  if (/\p{L}/u.test(rest)) return true;
  if (rest.trim() === '') return false;
  return rest !== text || /\p{Po}/u.test(rest);
};

/**
 * The English source strings, sorted and without repeats: the keys of
 * `lang/en.json`. Strings with no text of their own (`—`, `{a} {b}`) are
 * left out; they can still be replaced through each component's options.
 */
export function behaviorStringKeys(strings: unknown = BEHAVIOR_STRINGS): string[] {
  const keys = new Set<string>();
  const walk = (value: unknown): void => {
    if (typeof value === 'string') {
      if (hasText(value)) keys.add(value);
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(walk);
    }
  };
  walk(strings);
  return [...keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
