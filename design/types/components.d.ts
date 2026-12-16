// ArtisanPack UI component props — documentation, shared by the Livewire, React and Vue packages.
// Each prop maps to a data-* attribute styled by bundle.css.

export type Color = 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
export interface MenuItem { type?: 'item' | 'checkbox' | 'radio' | 'separator' | 'label'; label?: string; icon?: string; shortcut?: string; checked?: boolean; color?: 'error'; disabled?: boolean; }
export interface TableColumn { key: string; label: string; numeric?: boolean; sortable?: boolean; }

export interface ButtonProps {
  /** Default: solid. */
  variant?: 'solid' | 'soft' | 'outline' | 'ghost' | 'link';
  /** Default: primary. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  /** Default: md. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Default: false. */
  iconOnly?: boolean;
  /** Default: false. */
  loading?: boolean;
  /** Default: false. */
  disabled?: boolean;
  href?: string;
  leadingIcon?: string;
  trailingIcon?: string;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface InputProps {
  label?: string;
  hint?: string;
  error?: string | boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  leadingIcon?: string;
  trailingIcon?: string;
  prefix?: string;
  suffix?: string;
  /** Default: false. */
  required?: boolean;
  /** Default: false. */
  disabled?: boolean;
  /** Default: false. */
  readOnly?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface SelectProps {
  label?: string;
  options?: Array<{ value: string; label: string; disabled?: boolean }>;
  value?: string;
  placeholder?: string;
  /** Default: false. */
  searchable?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  error?: string | boolean;
  /** Default: false. */
  disabled?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface TextareaProps {
  label?: string;
  /** Default: 4. */
  rows?: number;
  maxLength?: number;
  /** Default: false. */
  autoResize?: boolean;
  hint?: string;
  error?: string | boolean;
  /** Default: false. */
  disabled?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface CheckboxProps {
  /** Default: false. */
  checked?: boolean | 'indeterminate';
  label?: string;
  description?: string;
  /** Default: false. */
  invalid?: boolean;
  /** Default: false. */
  disabled?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface RadioGroupProps {
  legend?: string;
  options?: Array<{ value: string; label: string; description?: string; meta?: string; disabled?: boolean }>;
  value?: string;
  /** Default: vertical. */
  orientation?: 'vertical' | 'horizontal';
  /** Default: default. */
  variant?: 'default' | 'cards';
  /** Default: false. */
  invalid?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface SegmentedControlProps {
  /** Strings, or { value, label, icon, disabled }. */
  options: Array<string | { value: string; label: string; icon?: string; disabled?: boolean }>;
  value?: string;
  /** Names the group (the radiogroup's accessible name). */
  label: string;
  /** Default: false. Hides the label visually; it still names the group. */
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  /** Default: false. */
  invalid?: boolean;
  /** Default: false. */
  disabled?: boolean;
  /** Default: false. */
  required?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: false. */
  fullWidth?: boolean;
  /** Extra classes per part, e.g. { track: "...", item: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface ToggleProps {
  /** Default: false. */
  checked?: boolean;
  label?: string;
  description?: string;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: primary. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  /** Default: false. */
  disabled?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface DatePickerProps {
  label?: string;
  /** Default: single. */
  mode?: 'single' | 'range';
  value?: string | [string, string];
  min?: string;
  max?: string;
  disabledDates?: string[];
  /** A comparison range on the same calendar (D-072): two ISO dates, or one while it's being picked. */
  comparison?: string[];
  /** Which range a picked day sets. Default: range. */
  selecting?: 'range' | 'comparison';
  /** One picked day makes a comparison as long as the range. Default: false. */
  matchLength?: boolean;
  /** Added to each comparison day's name. Default: comparison range. */
  comparisonLabel?: string;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  error?: string | boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface CardProps {
  /** Default: default. */
  surface?: 'default' | 'raised' | 'sunken' | 'glass-subtle' | 'glass' | 'glass-strong';
  /** Default: false. */
  interactive?: boolean;
  title?: string;
  description?: string;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface DialogProps {
  /** Default: false. */
  open?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: dialog. */
  role?: 'dialog' | 'alertdialog';
  /** Default: overlay. */
  surface?: 'overlay' | 'glass-subtle' | 'glass' | 'glass-strong';
  title?: string;
  description?: string;
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface DropdownMenuProps {
  items?: Array<MenuItem>;
  /** Default: start. */
  align?: 'start' | 'center' | 'end';
  /** Default: overlay. */
  surface?: 'overlay' | 'glass-subtle' | 'glass' | 'glass-strong';
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface ToastProps {
  title?: string;
  description?: string;
  /** Default: neutral. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  /** Default: default. */
  variant?: 'default' | 'inverse';
  /** Default: overlay. */
  surface?: 'overlay' | 'glass-subtle' | 'glass' | 'glass-strong';
  /** Default: 5000. */
  duration?: number;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface AlertProps {
  title?: string;
  description?: string;
  /** Default: neutral. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  /** Default: soft. */
  variant?: 'soft' | 'outline' | 'solid';
  surface?: 'glass-subtle' | 'glass' | 'glass-strong';
  /** Default: false. */
  dismissible?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface BadgeProps {
  /** Default: soft. */
  variant?: 'solid' | 'soft' | 'outline' | 'ghost';
  /** Default: neutral. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: false. */
  dot?: boolean;
  icon?: string;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface AvatarProps {
  name?: string;
  src?: string;
  /** Default: md. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Default: circle. */
  shape?: 'circle' | 'square';
  /** Default: neutral. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  status?: 'online' | 'away' | 'offline';
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface StatProps {
  label?: string;
  value?: string | number;
  delta?: string;
  trend?: 'up' | 'down' | 'flat';
  /** The delta's colour, apart from its arrow (#173): bounce rate down is positive. Unset, it follows trend. */
  sentiment?: 'positive' | 'negative' | 'neutral';
  /** New (no previous value) or missing (nothing to compare). Default: value. */
  deltaState?: 'value' | 'new' | 'missing';
  /** Crossfades a changing value without shifting the row; no live region. Default: false. */
  live?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: false. */
  emphasis?: boolean;
  /** Default: neutral. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  icon?: string;
  /** Default: false. */
  bare?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface GeoMapProps {
  /** One value per country (ISO 3166-1 alpha-2) or region (ISO 3166-2) (#171). */
  data?: Array<{ code: string; value: number | null; label?: string }>;
  /** Default: auto (us for US states, world for countries, else rank). */
  layout?: 'auto' | 'world' | 'us' | 'rank';
  /** The app's own tile layout; overrides layout. */
  tiles?: Array<{ code: string; row: number; column: number; label?: string }>;
  title?: string;
  description?: string;
  /** Click to filter: tiles with a value fire tile-select. */
  dimension?: string;
  selected?: string[];
  /** Default: ready. unknown: no location data; unavailable: no regions from this source. */
  state?: 'ready' | 'unknown' | 'unavailable';
  locale?: string;
  /** Default: false. */
  tabular?: boolean;
  prefix?: string;
  suffix?: string;
  /** Default: standard. */
  notation?: 'standard' | 'compact';
  strings?: Partial<Record<string, string>>;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface TableProps {
  columns?: Array<TableColumn>;
  rows?: Array<Record<string, unknown>>;
  /** Default: default. */
  density?: 'compact' | 'default' | 'comfortable';
  /** Default: false. */
  selectable?: boolean;
  /** Default: true. */
  stickyHeader?: boolean;
  /** Default: default. */
  surface?: 'default' | 'glass-subtle' | 'glass' | 'glass-strong';
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface TabsProps {
  items?: Array<{ value: string; label: string; count?: number; disabled?: boolean }>;
  value?: string;
  /** Default: segmented. */
  variant?: 'segmented' | 'underline';
  /** Default: md. */
  size?: 'sm' | 'md';
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface PaginationProps {
  page?: number;
  pageCount?: number;
  /** Default: 1. */
  siblings?: number;
  /** Default: false. */
  showSummary?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface BreadcrumbsProps {
  items?: Array<{ label: string; href?: string }>;
  /** Default: 4. */
  maxItems?: number;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface OutlineProps {
  items?: Array<{ id: string; label: string; level?: number }>;
  /** The container whose headings to list: a selector, ref or element. */
  target?: string | Element | { current: Element | null } | null;
  /** Default: 2. */
  minLevel?: number;
  /** Default: 3. */
  maxLevel?: number;
  /** Default: panel. */
  layout?: 'panel' | 'collapsible';
  /** Default: false. */
  open?: boolean;
  /** Default: false. */
  defaultOpen?: boolean;
  /** Default: 0. Space kept clear above a heading, in px. */
  offset?: number;
  /** Put before every id given to a target's headings, such as user-content-. */
  idPrefix?: string;
  /** Default: On this page. */
  title?: string;
  /** Default: false. */
  hideTitle?: boolean;
  onOpenChange?: (open: boolean) => void;
  classes?: Partial<Record<string, string>>;
}

export interface NavbarProps {
  /** Default: bar. */
  layout?: 'bar' | 'island';
  /** Default: default. */
  surface?: 'default' | 'glass-subtle' | 'glass' | 'glass-strong';
  /** Default: true. */
  sticky?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface AppShellProps {
  /** Default: false. */
  collapsed?: boolean;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface PageHeaderProps {
  title?: string;
  description?: string;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface ChartProps {
  type?: 'bar' | 'line' | 'area' | 'donut' | 'heatmap';
  /** Mark one { comparison: true } to draw the previous period dashed (#164); its labels are its own dates. */
  series?: Array<{ name: string; data: number[]; comparison?: boolean; labels?: string[] }>;
  labels?: string[];
  /** Default: false. */
  showTable?: boolean;
  /** Bars only. Default: vertical. Horizontal rows mirror in RTL (#166). */
  orientation?: 'vertical' | 'horizontal';
  /** Horizontal bars: rows past it are summed into an Other row. */
  limit?: number;
  /** Horizontal bars: the last category is your own Other bucket. Default: false. */
  other?: boolean;
  /** Markers and ranges on the category axis (#165); at and end are an index or a label. */
  annotations?: Array<{ id?: string; at: number | string; end?: number | string; title: string; kind?: string }>;
  gaps?: Array<{ start: number | string; end?: number | string }>;
  /** An index, or a category label; a numeric string is a label. */
  processing?: number | string;
  anomalies?: Array<{ id?: string; at: number | string; end?: number | string; label?: string }>;
  expected?: { low: number[]; high: number[] };
  /** Patterns on series 2–6 of bars, areas and slices (#170). Default: false. */
  patterns?: boolean;
  /** Names each series at its last point, or each bar's value (#170). Default: false. */
  directLabels?: boolean;
  /** Click to filter (#170): marks become buttons firing mark-select. Ignored by line and area. */
  dimension?: string;
  /** Categories already filtered on, by label or index: pressed. */
  selected?: Array<number | string>;
  /** Bars: a labelled line at the start of category at; bars from it on are series 2 (#169). */
  threshold?: { at: number | string; label?: string; below?: string; above?: string };
  /** Bars: an outlined, named run of categories. */
  band?: { start: number | string; end?: number | string; label?: string };
  /** Replacement strings for translation (labels holds the categories). */
  strings?: Partial<Record<string, string>>;
  /** Extra classes per part, e.g. { root: "...", label: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface FunnelChartProps {
  steps?: Array<{ label: string; value: number; description?: string; coverage?: string; coverageLabel?: string; time?: string }>;
  /** Default: rows. bars is for up to four steps (#167). */
  layout?: 'bars' | 'rows';
  /** Small multiples: one column per value of a dimension. */
  groups?: Array<{ name: string; values: number[] }>;
  title?: string;
  description?: string;
  /** Bars: adds the table view. Default: false. */
  tabular?: boolean;
  /** Replacement strings for translation. */
  labels?: Partial<Record<string, string>>;
  classes?: Partial<Record<string, string>>;
}

// ---- Extended components ----
export interface MenuNode { label: string; href?: string; icon?: string; badge?: string; children?: MenuNode[]; }

export interface ComboboxProps {
  options?: Array<{ value: string; label: string; description?: string }>;
  /** Default: false. */
  allowCreate?: boolean;
  /** Default: false. */
  async?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  classes?: Partial<Record<string, string>>;
}

export interface TagsProps {
  value?: string[];
  suggestions?: string[];
  max?: number;
  /** Default: 'neutral'. */
  color?: Color;
  classes?: Partial<Record<string, string>>;
}

export interface PasswordProps {
  /** Default: false. */
  showStrength?: boolean;
  requirements?: Array<{label, test}>;
  /** Default: current-password. */
  autocomplete?: 'current-password' | 'new-password';
  classes?: Partial<Record<string, string>>;
}

export interface PinProps {
  /** Default: 6. */
  length?: number;
  /** Default: false. */
  mask?: boolean;
  /** Default: numeric. */
  type?: 'numeric' | 'alphanumeric';
  /** Default: md. */
  size?: 'sm' | 'md';
  classes?: Partial<Record<string, string>>;
}

export interface CheckboxGroupProps {
  options?: Array<{ value: string; label: string; description?: string }>;
  value?: string[];
  /** Default: 1. */
  columns?: 1 | 2 | 3;
  /** Default: vertical. */
  orientation?: 'vertical' | 'horizontal';
  /** Default: default. */
  variant?: 'default' | 'cards';
  /** Default: false. */
  invalid?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface SelectGroupProps {
  groups?: Array<{label, options}>;
  /** Default: false. */
  attached?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface RangeProps {
  /** Default: 0 · 100 · 1. */
  min?: number;
  /** Default: 0 · 100 · 1. */
  max?: number;
  /** Default: 0 · 100 · 1. */
  step?: number;
  value?: number | [number, number];
  /** Default: focus. */
  showValue?: 'never' | 'focus' | 'always';
  marks?: Array<{ value: number; label: string }>;
  /** Default: primary. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  classes?: Partial<Record<string, string>>;
}

export interface RatingProps {
  value?: number;
  /** Default: true. */
  readOnly?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  count?: number;
  classes?: Partial<Record<string, string>>;
}

export interface ColorPickerProps {
  value?: string;
  /** Default: hex. */
  format?: 'hex' | 'rgb' | 'hsl' | 'oklch';
  /** Default: true. */
  alpha?: boolean;
  swatches?: string[];
  classes?: Partial<Record<string, string>>;
}

export interface FileProps {
  accept?: string;
  /** Default: false. */
  multiple?: boolean;
  maxSize?: number;
  /** Default: dropzone. */
  variant?: 'dropzone' | 'compact';
  classes?: Partial<Record<string, string>>;
}

export interface FieldsetProps {
  /** Default: panel. */
  variant?: 'panel' | 'divided' | 'plain';
  /** Default: false. */
  disabled?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface ValidationSummaryProps {
  errors?: Array<{field, message}>;
  /** Default: error. */
  color?: 'error' | 'warning';
  classes?: Partial<Record<string, string>>;
}

export interface SignatureProps {
  /** Default: draw. */
  mode?: 'draw' | 'type' | 'upload';
  /** Default: text. */
  penColor?: string;
  /** Default: false. */
  required?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface DateTimeProps {
  value?: string;
  /** Default: 30. */
  step?: number;
  /** Default: local. */
  timeZone?: string;
  classes?: Partial<Record<string, string>>;
}

export interface RichTextEditorProps {
  /** Default: default. */
  toolbar?: string | string[];
  maxLength?: number;
  /** Default: html. */
  output?: 'html' | 'markdown' | 'json';
  classes?: Partial<Record<string, string>>;
}

export interface CodeEditorProps {
  language?: string;
  /** Default: false. */
  readOnly?: boolean;
  diagnostics?: Array<{line, message, severity}>;
  classes?: Partial<Record<string, string>>;
}

export interface MarkdownProps {
  source?: string;
  /** Default: preview. */
  mode?: 'preview' | 'write' | 'split';
  /** Default: true. */
  sanitize?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface CodeProps {
  language?: string;
  /** Default: false. */
  numbered?: boolean;
  highlight?: number[];
  fileName?: string;
  classes?: Partial<Record<string, string>>;
}

export interface KbdProps {
  keys?: string[];
  /** Default: md. */
  size?: 'sm' | 'md';
  classes?: Partial<Record<string, string>>;
}

export interface SaveStatusProps {
  /** Default: idle. */
  status?: 'idle' | 'saving' | 'saved' | 'offline' | 'error' | 'conflict';
  /** When the last save finished. */
  savedAt?: string | number | Date;
  /** Default: 0. Changes waiting while offline. */
  queued?: number;
  message?: string;
  /** Default: md. */
  size?: 'sm' | 'md';
  locale?: string;
  /** Default: 2000. Minimum ms between announcements. */
  throttle?: number;
  labels?: Partial<Record<string, string>>;
  classes?: Partial<Record<string, string>>;
}

export interface ClipboardProps {
  value?: string;
  /** Default: 2000. */
  timeout?: number;
  classes?: Partial<Record<string, string>>;
}

export interface DiffProps {
  /** Default: unified. */
  view?: 'unified' | 'split';
  /** Default: true. */
  wordLevel?: boolean;
  /** Default: 3. */
  context?: number;
  classes?: Partial<Record<string, string>>;
}

export interface HeadingProps {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  size?: 1 | 2 | 3 | 4 | 5 | 6;
  classes?: Partial<Record<string, string>>;
}

export interface TextProps {
  /** Default: md. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'lead';
  /** Default: default. */
  tone?: 'default' | 'muted' | 'success' | 'warning' | 'error';
  /** Default: regular. */
  weight?: 'regular' | 'medium' | 'semibold';
  truncate?: boolean | number;
  clamp?: boolean | number;
  classes?: Partial<Record<string, string>>;
}

export interface LinkProps {
  /** Default: primary. */
  tone?: 'primary' | 'muted';
  /** Default: false. */
  standalone?: boolean;
  /** Default: false. */
  external?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface DividerProps {
  /** Default: horizontal. */
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  /** Default: subtle. */
  strength?: 'subtle' | 'strong';
  classes?: Partial<Record<string, string>>;
}

export interface IconProps {
  name?: string;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  label?: string;
  /** Default: auto. */
  mirror?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface MenuProps {
  items?: Array<MenuNode>;
  /** Default: true. */
  collapsible?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface StepsProps {
  steps?: Array<{title, description?, state}>;
  /** Default: horizontal. */
  orientation?: 'horizontal' | 'vertical';
  /** Default: false. */
  clickable?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface SpotlightProps {
  groups?: Array<{label, items}>;
  /** Default: ⌘K. */
  shortcut?: string;
  /** Default: true. */
  recent?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface AccordionProps {
  /** Default: single. */
  type?: 'single' | 'multiple';
  /** Default: default. */
  variant?: 'default' | 'separated' | 'flush';
  defaultOpen?: string[];
  classes?: Partial<Record<string, string>>;
}

export interface CollapseProps {
  /** Default: false. */
  open?: boolean;
  /** Default: section. */
  variant?: 'section' | 'read-more';
  classes?: Partial<Record<string, string>>;
}

export interface DrawerProps {
  /** Default: end. */
  side?: 'end' | 'start' | 'bottom';
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: true. */
  modal?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface PopoverProps {
  /** Default: bottom. */
  placement?: 'top' | 'bottom' | 'start' | 'end';
  /** Default: true. */
  arrow?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface FilterChipProps {
  /** The filter's name, such as Label. */
  label: string;
  /** What it's set to: up to maxValues are spelled out, the rest counted. */
  value?: string | string[];
  /** Overrides "active when there's a value". */
  active?: boolean;
  /** Default: 2. */
  maxValues?: number;
  /** Default: true. */
  clearable?: boolean;
  /** Default: false. */
  open?: boolean;
  /** Default: false. React only. */
  defaultOpen?: boolean;
  /** Default: bottom. */
  placement?: 'top' | 'bottom' | 'start' | 'end';
  /** Default: true. */
  portal?: boolean;
  icon?: string;
  /** Default: md. */
  size?: 'sm' | 'md';
  /** Default: false. */
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClear?: () => void;
  /** separator, join, more, moreAccessible, clear. */
  labels?: Partial<Record<string, string>>;
  classes?: Partial<Record<string, string>>;
}

export interface TooltipProps {
  content?: string;
  /** Default: top. */
  placement?: 'top' | 'bottom' | 'start' | 'end';
  /** Default: 400. */
  delay?: number;
  classes?: Partial<Record<string, string>>;
}

export interface UserMenuProps {
  user?: { name: string; email: string; avatar?: string };
  workspaces?: Array<{ id: string; name: string }>;
  /** Default: true. */
  showTheme?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface LoadingProps {
  /** Default: md. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Default: Loading. */
  label?: string;
  /** Default: 300. */
  delay?: number;
  classes?: Partial<Record<string, string>>;
}

export interface ProgressProps {
  value?: number;
  /** Default: 100. */
  max?: number;
  /** Default: false. */
  indeterminate?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: primary. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  classes?: Partial<Record<string, string>>;
}

export interface ProgressRadialProps {
  value?: number;
  /** Default: 64. */
  size?: number;
  /** Default: 6. */
  thickness?: number;
  /** Default: primary. */
  color?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';
  classes?: Partial<Record<string, string>>;
}

export interface StreamableContentProps {
  /** Default: streaming. */
  state?: 'waiting' | 'streaming' | 'done' | 'error' | 'stopped';
  onStop?: () => void;
  classes?: Partial<Record<string, string>>;
}

export interface SkeletonProps {
  /** Default: block. */
  shape?: 'block' | 'text' | 'circle';
  width?: string;
  height?: string;
  classes?: Partial<Record<string, string>>;
}

export interface EmptyStateProps {
  /** Default: first-use. */
  variant?: 'first-use' | 'no-results' | 'cleared';
  /** Default: md. */
  size?: 'sm' | 'md';
  /** Default: center. */
  align?: 'center' | 'start';
  classes?: Partial<Record<string, string>>;
}

export interface ErrorStateProps {
  /** Default: request. */
  variant?: 'request' | 'offline' | 'not-found' | 'forbidden';
  code?: string;
  classes?: Partial<Record<string, string>>;
}

export interface SparklineProps {
  data?: number[];
  /** Default: line. */
  kind?: 'line' | 'area' | 'bar';
  /** Default: 96 · 28. */
  width?: number;
  /** Default: 96 · 28. */
  height?: number;
  classes?: Partial<Record<string, string>>;
}

export interface KpiCardProps {
  stat?: StatProps;
  trend?: number[];
  target?: { value: number; label: string };
  period?: string;
  classes?: Partial<Record<string, string>>;
}

export interface TimelineProps {
  items?: Array<{icon?, color?, title, time, body?}>;
  /** Default: icon. sessions renders days (D-080). */
  variant?: 'icon' | 'dot' | 'sessions';
  /** With variant sessions: the days, from groupTimelineSessions. */
  days?: TimelineSessionDay[];
  /** With variant sessions: each day's heading level, 2 to 6. Default: 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** With variant sessions. Default: Before sign-in · linked. */
  linkedLabel?: string;
  classes?: Partial<Record<string, string>>;
}

export interface ListItemProps {
  /** Default: false. */
  interactive?: boolean;
  /** Default: false. */
  selected?: boolean;
  /** Default: false. */
  disabled?: boolean;
  /** Default: plain. */
  variant?: 'plain' | 'bordered' | 'divided';
  classes?: Partial<Record<string, string>>;
}

export interface CalendarProps {
  /** Default: month. */
  view?: 'month' | 'week' | 'day' | 'agenda';
  events?: Array<{start, end?, title, color}>;
  /** Default: locale. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  classes?: Partial<Record<string, string>>;
}

export interface ImageGalleryProps {
  images?: Array<{src, alt, caption?}>;
  /** Default: 4. */
  columns?: number;
  /** Default: false. */
  featured?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface ImageLibraryProps {
  /** Default: grid. */
  view?: 'grid' | 'list';
  /** Default: multiple. */
  selectable?: 'single' | 'multiple';
  accept?: string;
  classes?: Partial<Record<string, string>>;
}

export interface CarouselProps {
  /** Default: 1. */
  perView?: number;
  /** Default: false. */
  loop?: boolean;
  /** Default: false. */
  autoplay?: boolean;
  classes?: Partial<Record<string, string>>;
}

export interface ImageSliderProps {
  images?: Array<{src, alt, caption?}>;
  /** Default: 21 / 9. */
  aspectRatio?: string;
  classes?: Partial<Record<string, string>>;
}

export interface ThemeToggleProps {
  /** Default: system. */
  value?: 'light' | 'dark' | 'high-contrast' | 'system';
  /** Default: segmented. */
  variant?: 'segmented' | 'icon' | 'menu';
  classes?: Partial<Record<string, string>>;
}

export interface ThemePreviewProps {
  options?: Array<{value, label, theme?, preset?}>;
  value?: string;
  classes?: Partial<Record<string, string>>;
}

export interface DashboardItem { id: string; x: number; y: number; w: number; h: number; size?: string; }
export interface DashboardSize { name: string; w: number; h: number; label?: string; }

export interface DashboardGridProps {
  /** Where each widget sits in the widest grid, in cells. */
  layout: DashboardItem[];
  /** Default: false. */
  editing?: boolean;
  /** Default: 12. */
  columns?: number;
  /** Default: S 3×2, M 4×4, L 6×4, XL 12×4. */
  sizes?: DashboardSize[];
  /** Default: Dashboard. */
  label?: string;
  onLayoutChange?: (layout: DashboardItem[], change: { type: 'move' | 'resize' | 'remove'; id: string; method: 'pointer' | 'keyboard' }) => void;
  onRemove?: (id: string) => void;
  /** grip, remove, instructions, grabbed, moved, resized, limit, dropped, cancelled, removed, … */
  labels?: Partial<Record<string, string>>;
  classes?: Partial<Record<string, string>>;
}

export interface DashboardWidgetProps {
  widgetId: string;
  title: string;
  description?: string;
  /** The size names it supports. Default: all. */
  sizes?: string[];
  /** Default: true. */
  removable?: boolean;
  /** Default: false. */
  loading?: boolean;
  /** Default: false. */
  empty?: boolean;
  /** Default: Nothing to show yet. */
  emptyText?: string;
  error?: string;
  classes?: Partial<Record<string, string>>;
}

export interface AnnouncerProps {
  /** Default: 150. Messages this close together, in ms, are read as one. */
  delay?: number;
  /** Default: 0. Least ms between two utterances of the same politeness. */
  throttle?: number;
  /** Default: 7000. Empties the region after speaking; 0 keeps it. */
  clearAfter?: number;
  /** Default: window. */
  listen?: 'window' | 'none';
  classes?: Partial<Record<string, string>>;
}

export interface ReportPage {
  id: string;
  label: string;
  href: string;
  icon?: string;
  group?: string;
  /** Default: 100. */
  order?: number;
  /** The registering package, credited under the page header. */
  package?: string;
  badge?: string;
  /** Settings-style: last in the sidebar, an icon button when embedded. */
  utility?: boolean;
  hidden?: boolean;
}

export interface ReportShellProps {
  pages: ReportPage[];
  groups?: { id: string; label?: string }[];
  /** An id or a path. */
  current?: string;
  /** Default: false. */
  embedded?: boolean;
  /** Default: ready. */
  state?: 'ready' | 'loading' | 'refreshing' | 'stale' | 'empty' | 'error';
  globalBar?: unknown;
  pageHeader?: unknown;
  notice?: unknown;
  emptyState?: unknown;
  errorState?: unknown;
  mobileActions?: unknown;
  brand?: unknown;
  footer?: unknown;
  /** Default: false. */
  collapsed?: boolean;
  /** Default: false. */
  collapsible?: boolean;
  /** Default: false. */
  navOpen?: boolean;
  locale?: string;
  /** Default: Reports. */
  label?: string;
  skipLabel?: string;
  collapseLabel?: string;
  /** Default: Open navigation. */
  navTriggerLabel?: string;
  /** Default: Report updating. */
  busyLabel?: string;
  /** Default: Provided by {package}. */
  creditLabel?: string;
  classes?: Partial<Record<string, string>>;
}

/** GlobalBar (#176, D-074). The report state round-trips through the URL with parseReportState and serializeReportState. */
export interface ReportFilter {
  dimension: string;
  operator: string;
  values: string[];
}

export interface ReportState {
  site: string | null;
  range: { preset: 'today' | '7d' | '28d' | '90d' | 'month' } | { from: string; to: string };
  timeZone: string | null;
  comparison: 'off' | 'previous' | 'year' | { from: string; to: string };
  filters: ReportFilter[];
  view: Record<string, string>;
  params: [string, string][];
}

export interface ReportDimension {
  key: string;
  label: string;
  group?: string;
  /** Default: is, is_not, contains, not_contains. */
  operators?: string[];
  operatorLabels?: Record<string, string>;
  /** Default: text. url values stay LTR. */
  type?: 'text' | 'url' | 'number' | 'enum';
  values?: { value: string; label: string }[];
  package?: string;
}

export interface GlobalBarProps {
  /** The report state. */
  value?: ReportState;
  /** React only. */
  defaultValue?: ReportState;
  dimensions?: ReportDimension[];
  /** Default: today, 7d, 28d, 90d, month. */
  ranges?: ('today' | '7d' | '28d' | '90d' | 'month')[];
  /** Default: off, previous, year. */
  comparisons?: ('off' | 'previous' | 'year')[];
  /** Today, ISO, in the report's time zone. */
  today?: string;
  locale?: string;
  /** Such as "America/Chicago · UTC−06:00". */
  timeZoneLabel?: string;
  /** Default: true. */
  copyLink?: boolean;
  /** A report mode that's on: the strip under the bar. */
  mode?: { label: string; description?: string; action: string; href?: string; icon?: string };
  /** Default: Report scope and filters. */
  label?: string;
  onValueChange?: (change: {
    state: ReportState;
    reason:
      | 'site'
      | 'range'
      | 'comparison'
      | 'filter-add'
      | 'filter-change'
      | 'filter-remove'
      | 'filters-clear'
      | 'mode'
      | 'view';
    filter?: ReportFilter;
  }) => void;
  onModeExit?: () => void;
  /** Copy link copied the URL, or opened the panel (copied false). Fires as the bubbling `link-copy` event. */
  onLinkCopy?: (detail: { url: string; copied: boolean }) => void;
  /** filters, filtersGroup, addFilter, clearAll, more, moreAccessible, remove, copyLink, copied, sheetTrigger, operators, added, removed, cleared, … */
  labels?: Partial<Record<string, unknown>>;
  classes?: Partial<Record<string, string>>;
}

export interface WidgetFrameProps {
  /** The widget's name; its heading, which also names the root. */
  title: string;
  /** 2 to 6. Default: 3. */
  headingLevel?: number;
  description?: string;
  /** Site, range and comparison, such as "acme.com · Last 28 days vs previous 28". Leave out inside a report shell. */
  scope?: string;
  /** A link to the full report, at the end of the scope line. */
  reportHref?: string;
  /** Default: Open report. */
  reportLabel?: string;
  /** Read-only filters as readable strings, such as "Country is United States". */
  filters?: string[];
  /** Default: Filters. */
  filtersLabel?: string;
  /** Default: full. */
  size?: 'compact' | 'full';
  /** Default: ready. */
  state?: 'ready' | 'loading' | 'refreshing' | 'stale' | 'empty' | 'error';
  /** Default: Updating. */
  refreshingLabel?: string;
  /** Default: Loading. */
  loadingLabel?: string;
  /** Default: Processing. */
  staleLabel?: string;
  /** Default: No data for this period. */
  emptyText?: string;
  error?: string;
  classes?: Partial<Record<string, string>>;
}

export interface SummaryCalloutProps {
  /** Default: plain. */
  variant?: 'ai' | 'plain';
  /** Default: ready. */
  state?: 'ready' | 'writing';
  caption?: string;
  /** Default: false. */
  open?: boolean;
  /** Default: AI. */
  aiLabel?: string;
  /** Default: Written by AI. */
  aiDescription?: string;
  /** Default: Explain. */
  explainLabel?: string;
  /** Default: How this summary was written. */
  explainTitle?: string;
  /** Default: Writing summary…. */
  writingLabel?: string;
  onOpenChange?: (open: boolean) => void;
  classes?: Partial<Record<string, string>>;
}

export interface LiveIndicatorProps {
  /** Default: live. paused is by the reader (or after idling), hidden because the tab is hidden. */
  state?: 'live' | 'paused' | 'hidden' | 'updating' | 'error';
  /** When the data on screen was last updated. */
  updatedAt?: string | number | Date;
  /** Seconds until the next try, for error's announcement. */
  retryIn?: number;
  /** Default: md. */
  size?: 'sm' | 'md';
  locale?: string;
  /** Default: true. Sends each pause, failure and resume to the page's Announcer. */
  announce?: boolean;
  labels?: Partial<Record<string, string>>;
  classes?: Partial<Record<string, string>>;
}

export interface EventLogEntry {
  id: string | number;
  /** ISO, epoch ms or a Date. */
  time: string | number | Date;
  /** The event's kind, such as pageview: the default repeat key and the row's data-type. */
  type: string;
  /** What happened, translated: "Page view". */
  label: string;
  /** Several of it: "page views", or one per plural category. */
  pluralLabel?: string | Partial<Record<'zero' | 'one' | 'two' | 'few' | 'many' | 'other', string>>;
  /** The page or event name. */
  target?: string;
  /** Short facts: country code, device class. Never visitor ids, IPs or user agents. */
  meta?: string[];
  icon?: string;
  /** What counts as a repeat. Default: type and target. */
  key?: string;
}

export interface EventLogProps {
  /** Pass the whole latest list; ids already taken in are skipped. */
  entries?: EventLogEntry[];
  /** Rows kept. Default: 50. */
  cap?: number;
  /** Least ms between inserts. Default: 1000. */
  interval?: number;
  /** Events a minute over which repeats group. Default: 60. */
  groupAbove?: number;
  /** Ms within which repeats group. Default: 10000. */
  groupWindow?: number;
  /** Ms a new row is marked new. Default: 1000. */
  highlight?: number;
  /** The user's pause (the Pause button). Default: false. */
  paused?: boolean;
  locale?: string;
  timeZone?: string;
  /** Every built-in text; counted ones also take Zero/One/Two/Few/Many forms (rateOne, showNewFew, …). */
  strings?: Partial<Record<string, string>>;
  onPausedChange?: (paused: boolean) => void;
  /** Extra classes per part, e.g. { list: "...", item: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface TimelineSessionDay {
  key: string;
  label: string;
  devices: Array<{
    key: string;
    label: string;
    icon?: string;
    sessions: Array<{
      id: string;
      time: string;
      datetime: string;
      badge?: { label: string; icon?: string; color?: string };
      linked: boolean;
      meta: Array<{ label?: string; value: string }>;
      events: Array<{ id: string; time: string; datetime: string; title: string; icon?: string }>;
    }>;
  }>;
}

export interface RestrictedValueProps {
  /** What is hidden and what would show it. Default: Hidden. You don't have access to this. The default slot replaces it. There's deliberately no prop for the hidden value. */
  text?: string;
  /** Default: inline. */
  variant?: 'inline' | 'notice';
  classes?: Partial<Record<string, string>>;
}

export interface LockedFieldProps {
  label: string;
  /** The value the config sets, as people read it, such as "Domain". */
  value: string;
  /** The config key that fixes it, such as analytics.tenancy.resolver. */
  source?: string;
  /** The file the key lives in, such as config/analytics.php. */
  file?: string;
  /** Replaces the built reason. */
  reason?: string;
  /** Default: true. */
  badge?: boolean;
  /** Default: md. */
  size?: 'sm' | 'md';
  /** Default: Set in config. */
  badgeLabel?: string;
  /** Default: Fixed by {source}, so it can't be changed here. */
  reasonLabel?: string;
  /** Default: Fixed in {file} ({source}), so it can't be changed here. */
  reasonWithFileLabel?: string;
  classes?: Partial<Record<string, string>>;
}

export interface TruncateMiddleProps {
  /** The whole path or title: the accessible name and the Tooltip's text. */
  value: string;
  /** path keeps the last segment and is always LTR; text keeps the last words in its own direction. Default: path. */
  kind?: 'path' | 'text';
  /** The most characters the end keeps whole. Default: 16. */
  end?: number;
  /** Shows the whole value in a Tooltip while it's cut. Default: true. */
  tooltip?: boolean;
  /** Default: top. */
  placement?: 'top' | 'bottom';
  /** Milliseconds before the Tooltip shows on hover. Default: 400. */
  delay?: number;
  /** Extra classes per part, e.g. { start: "..." }. */
  classes?: Partial<Record<'root' | 'label' | 'start' | 'end' | 'tooltip', string>>;
}

export interface ConditionProperty {
  key: string;
  label: string;
  /** Default: text. */
  type?: 'text' | 'url' | 'number' | 'enum' | 'boolean';
  operators?: string[];
  operatorLabels?: Record<string, string>;
  values?: { value: string; label: string }[];
  group?: string;
  /** False leaves it out. Default: true. */
  filterable?: boolean;
  package?: string;
}

export interface Condition {
  id: string;
  property: string;
  operator: string;
  value: string;
}

export interface ConditionBuilderProps {
  value?: Condition[];
  properties: ConditionProperty[];
  /** Default: 0. */
  min?: number;
  max?: number;
  /** Default: Conditions. */
  label?: string;
  hint?: string;
  error?: string;
  /** Per-row messages keyed by row id. */
  errors?: Record<string, { property?: string; operator?: string; value?: string }>;
  /** Default: sm. */
  size?: 'sm' | 'md';
  disabled?: boolean;
  /** Submits name[0][property], name[0][operator], name[0][value], … */
  name?: string;
  /** Announces adds and removals through the page's Announcer. Default: true. */
  announce?: boolean;
  /** Replaces the built-in text (CONDITION_STRINGS). */
  strings?: Record<string, unknown>;
  /** Extra classes per part, e.g. { row: "..." }. */
  classes?: Partial<Record<string, string>>;
}

export interface SettingsLayoutSection {
  id: string;
  label: string;
  href: string;
  icon?: string;
}

export interface SettingsLayoutChange {
  id?: string;
  /** What changed, such as "Video tracking". */
  label: string;
  /** Its new value or what happened, such as "off". */
  summary?: string;
}

export interface SettingsLayoutProps {
  sections: SettingsLayoutSection[];
  /** The current section's id; its item gets aria-current="page". */
  current?: string;
  title: string;
  description?: string;
  /** Default: 1. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The unsaved changes, or their number. Default: []. */
  changes?: SettingsLayoutChange[] | number;
  /** The errors to fix, as ValidationSummary takes them, or their number. Default: []. */
  errors?: { field: string; message: string }[] | number;
  /** Default: false. */
  saving?: boolean;
  /** Asks before leaving with unsaved changes. Default: true. */
  guard?: boolean;
  /** Default: the current section's label. */
  leaveSection?: string;
  /** Default: Settings. */
  navLabel?: string;
  /** Default: Unsaved changes. */
  saveBarLabel?: string;
  /** Replaces the built-in text (SETTINGS_LAYOUT_STRINGS). */
  strings?: Record<string, string>;
  locale?: string;
  classes?: Partial<Record<string, string>>;
}

export interface SettingsSectionProps {
  title: string;
  description?: string;
  /** Shows the "Changed" badge. Default: false. */
  changed?: boolean;
  /** Default: Changed. */
  changedLabel?: string;
  /** Default: 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  classes?: Partial<Record<string, string>>;
}

type EmailChange = {
  direction: 'up' | 'down' | 'flat';
  text: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
};

type EmailBlock =
  | {
      type: 'stats';
      items: { label: string; value: string; href?: string; change?: EmailChange }[];
      heading?: string;
    }
  | {
      type: 'summary';
      text: string;
      heading?: string;
      ai?: boolean;
      note?: string;
      link?: { label: string; href: string };
    }
  | { type: 'notice'; tone?: 'info' | 'warning'; title?: string; text: string }
  | {
      type: 'rows';
      heading: string;
      source?: string;
      rows: { label: string; value: string; href?: string; change?: EmailChange }[];
    }
  | { type: 'paragraph'; text: string; muted?: boolean }
  | { type: 'button'; label: string; href: string };

/** Email (#185, D-086): rendered on the server to an HTML and a plain-text part. */
export interface EmailProps {
  title: string;
  subject?: string;
  preheader?: string;
  brand?: string;
  subtitle?: string;
  blocks: EmailBlock[];
  footer?: { reason?: string; links?: { label: string; href: string }[]; sender?: string };
  lang?: string;
  dir?: 'ltr' | 'rtl';
  theme?: 'light' | 'dark';
  palette?: Partial<Record<string, string>>;
  darkPalette?: Partial<Record<string, string>>;
  width?: number;
  strings?: Partial<Record<'up' | 'down' | 'flat' | 'ai' | 'statsHeading' | 'link', string>>;
}
