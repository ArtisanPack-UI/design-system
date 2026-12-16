/**
 * The Markdown editing toolbar (#157): the formatting commands, their
 * keyboard shortcuts and the text edits they make to the source Textarea,
 * plus split mode's scroll sync. Every stack renders the same toolbar markup
 * and drives it through these helpers, so the edits, the keys and the focus
 * order are identical in Livewire (the `apuiMarkdown` Alpine component),
 * React and Vue.
 *
 *   <div data-scope="markdown" data-part="toolbar" role="toolbar" aria-label="Formatting"
 *        aria-controls="notes-source">
 *     <button type="button" data-scope="markdown" data-part="button" data-command="bold"
 *             aria-label="Bold" aria-keyshortcuts="Meta+B Control+B">…</button>
 *     <span data-scope="markdown" data-part="divider"></span>
 *     …
 *   </div>
 *
 * Edits go through the browser's own `insertText`, so Undo works and the
 * Textarea fires `input` as if the user typed (x-model, wire:model, React's
 * onChange and Vue's v-model all see it).
 */
import {
  isApplePlatform,
  parseShortcut,
  shortcutAria,
  shortcutKeys,
  type Shortcut,
} from '../widgets/spotlight';
import { MARKDOWN_LABELS } from '../data/markdown';
import { rovingKeydown, syncRovingTabIndex } from './roving';

/** A formatting command, one per toolbar button. */
export type MarkdownCommand =
  | 'heading2'
  | 'heading3'
  | 'bold'
  | 'italic'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'quote'
  | 'code'
  | 'link';

/** What a shortcut can do: run a command, or move focus to the toolbar. */
export type MarkdownShortcutAction = MarkdownCommand | 'focusToolbar';

/** A toolbar entry: a command, or `|` for a divider. */
export type MarkdownToolbarItem = MarkdownCommand | '|';

/**
 * Shortcuts by action, as modifiers and a key joined with `+` (`mod+b`):
 * `mod` is ⌘ on Apple platforms and Ctrl elsewhere; `ctrl`, `meta`, `alt` and
 * `shift` are also accepted. `false`, `null` or `''` turns one off.
 */
export type MarkdownShortcuts = Partial<Record<MarkdownShortcutAction, string | false | null>>;

/** Each command's icon, a registry name (D-017). */
export const MARKDOWN_TOOLBAR_COMMANDS: Readonly<Record<MarkdownCommand, { icon: string }>> = {
  heading2: { icon: 'heading-2' },
  heading3: { icon: 'heading-3' },
  bold: { icon: 'bold' },
  italic: { icon: 'italic' },
  bulletList: { icon: 'list' },
  orderedList: { icon: 'list-ordered' },
  taskList: { icon: 'list-checks' },
  quote: { icon: 'quote' },
  code: { icon: 'code' },
  link: { icon: 'link' },
};

/** The default toolbar, in order. */
export const MARKDOWN_TOOLBAR: readonly MarkdownToolbarItem[] = [
  'heading2',
  'heading3',
  '|',
  'bold',
  'italic',
  '|',
  'bulletList',
  'orderedList',
  'taskList',
  '|',
  'quote',
  'code',
  'link',
];

/**
 * The default shortcuts. They follow GitHub's and Google Docs' bindings and
 * skip keys a browser or OS keeps for itself: ⌘⇧3 to ⌘⇧5 (macOS screenshots),
 * ⌘⇧C (Chrome's element picker), ⌘H (macOS Hide) and Ctrl+Alt+T (a Linux
 * terminal). The toolbar's own shortcut needs no function key, since iPad
 * keyboards have none. Inside the source, `mod+k` inserts a link rather than
 * reaching a page-wide ⌘K (Spotlight); turn it off or remap it to keep ⌘K
 * global.
 */
export const MARKDOWN_TOOLBAR_SHORTCUTS: Readonly<Record<MarkdownShortcutAction, string>> = {
  heading2: 'mod+alt+2',
  heading3: 'mod+alt+3',
  bold: 'mod+b',
  italic: 'mod+i',
  bulletList: 'mod+shift+8',
  orderedList: 'mod+shift+7',
  taskList: 'mod+shift+9',
  quote: 'mod+shift+.',
  code: 'mod+e',
  link: 'mod+k',
  focusToolbar: 'alt+shift+t',
};

/** Whether a name is a command: own keys only, so `constructor` or `toString` never pass. */
function isMarkdownCommand(name: unknown): name is MarkdownCommand {
  return (
    typeof name === 'string' &&
    Object.prototype.hasOwnProperty.call(MARKDOWN_TOOLBAR_COMMANDS, name)
  );
}

/**
 * The toolbar to render. `true`, `undefined` or `'default'` is the default
 * toolbar; `false` or `'none'` none. A list keeps its known commands and
 * dividers; dividers never lead, trail or double up.
 */
export function resolveMarkdownToolbar(
  toolbar: boolean | string | readonly string[] | null | undefined,
): MarkdownToolbarItem[] {
  if (toolbar === false || toolbar === 'none' || toolbar === null) return [];
  const list = Array.isArray(toolbar) ? (toolbar as readonly string[]) : MARKDOWN_TOOLBAR;
  const items: MarkdownToolbarItem[] = [];
  for (const item of list) {
    if (item === '|') {
      if (items.length > 0 && items[items.length - 1] !== '|') items.push('|');
    } else if (isMarkdownCommand(item)) {
      items.push(item);
    }
  }
  if (items[items.length - 1] === '|') items.pop();
  return items;
}

/**
 * The shortcuts in effect: the defaults with the caller's changes. A key set
 * to `false`, `null` or `''` maps to `null` (off); `undefined` keeps the
 * default.
 */
export function resolveMarkdownShortcuts(
  overrides: MarkdownShortcuts | null | undefined,
): Record<MarkdownShortcutAction, string | null> {
  const resolved = { ...MARKDOWN_TOOLBAR_SHORTCUTS } as Record<
    MarkdownShortcutAction,
    string | null
  >;
  for (const [action, shortcut] of Object.entries(overrides ?? {})) {
    if (
      !Object.prototype.hasOwnProperty.call(MARKDOWN_TOOLBAR_SHORTCUTS, action) ||
      shortcut === undefined
    )
      continue;
    resolved[action as MarkdownShortcutAction] =
      typeof shortcut === 'string' && shortcut.trim() !== '' ? shortcut.trim() : null;
  }
  return resolved;
}

/** A shortcut as `aria-keyshortcuts` (`Meta+B Control+B` for `mod+b`), or `undefined` when it's off. */
export function markdownShortcutAria(shortcut: string | null | undefined): string | undefined {
  return shortcutAria(shortcut);
}

/** A shortcut's keys for its tooltip: `['⌘', 'B']` on Apple platforms, `['Ctrl', 'B']` elsewhere. */
export function markdownShortcutKeys(shortcut: string | null | undefined, apple = false): string[] {
  return shortcutKeys(shortcut, apple);
}

// ---------------------------------------------------------------------------
// Matching keys

/** The physical key (`KeyboardEvent.code`) for a punctuation key, for layouts and modifiers that change the character. */
const PUNCTUATION_CODES: Readonly<Record<string, string>> = {
  '.': 'period',
  ',': 'comma',
  '/': 'slash',
  ';': 'semicolon',
  "'": 'quote',
  '[': 'bracketleft',
  ']': 'bracketright',
  '-': 'minus',
  '=': 'equal',
  '`': 'backquote',
  '\\': 'backslash',
};

/** The `code` a key is on when its character doesn't come through: Alt and Shift change it (⌥2 is ™, ⇧8 is *). */
function keyCode(key: string): string | undefined {
  if (/^[a-z]$/.test(key)) return `key${key}`;
  if (/^[0-9]$/.test(key)) return `digit${key}`;
  return PUNCTUATION_CODES[key];
}

/**
 * Whether a keydown is the shortcut. Every modifier must match exactly, so
 * `mod+b` and `mod+shift+b` stay apart, and AltGr (which reports Ctrl and
 * Alt on Windows) never fires one, so it keeps typing its characters.
 */
export function matchesMarkdownShortcut(
  event: KeyboardEvent,
  shortcut: string | Shortcut | null | undefined,
  apple = isApplePlatform(),
): boolean {
  const parsed = typeof shortcut === 'string' ? parseShortcut(shortcut) : shortcut;
  if (!parsed || event.isComposing) return false;
  if (event.getModifierState?.('AltGraph')) return false;
  const ctrl = parsed.ctrl || (parsed.mod && !apple);
  const meta = parsed.meta || (parsed.mod && apple);
  if (
    event.ctrlKey !== ctrl ||
    event.metaKey !== meta ||
    event.altKey !== parsed.alt ||
    event.shiftKey !== parsed.shift
  ) {
    return false;
  }
  if (event.key.toLowerCase() === parsed.key) return true;
  const code = keyCode(parsed.key);
  return code !== undefined && event.code.toLowerCase() === code;
}

/** The action a keydown's shortcut asks for, or `null`. */
export function markdownShortcutAction(
  event: KeyboardEvent,
  shortcuts: Readonly<Record<MarkdownShortcutAction, string | null>>,
  apple = isApplePlatform(),
): MarkdownShortcutAction | null {
  for (const [action, shortcut] of Object.entries(shortcuts)) {
    if (shortcut && matchesMarkdownShortcut(event, shortcut, apple)) {
      return action as MarkdownShortcutAction;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Edits

/** One edit: replace `from`…`to` with `text`, then select `selectionStart`…`selectionEnd`. */
export interface MarkdownEdit {
  from: number;
  to: number;
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

/** Options for {@link markdownEdit} and {@link runMarkdownCommand}. */
export interface MarkdownEditOptions {
  /** The placeholder URL a new link gets, selected so typing replaces it. Translate it. @defaultValue `'url'` */
  linkUrl?: string;
}

/** How many `char`s run from `index` forward (`step` 1), or back from just before it (`step` -1). */
function runOf(char: string, text: string, index: number, step: 1 | -1): number {
  let count = 0;
  for (let i = step === 1 ? index : index - 1; i >= 0 && text[i] === char; i += step) count++;
  return count;
}

/** The longest run of backticks in `text`, counted in one pass, however long the text. */
function longestBackticks(text: string): number {
  let longest = 0;
  let run = 0;
  for (const char of text) {
    run = char === '`' ? run + 1 : 0;
    if (run > longest) longest = run;
  }
  return longest;
}

/** Whether `text` holds a run of exactly `size` backticks, which would close a span that size. */
function hasBacktickRun(text: string, size: number): boolean {
  let run = 0;
  for (const char of text) {
    if (char === '`') {
      run++;
    } else {
      if (run === size) return true;
      run = 0;
    }
  }
  return run === size;
}

const WORD = /[\p{L}\p{N}_]/u;

/** How bold or italic wraps text, finds its markers, and picks the marker to add. */
interface InlineWrap {
  /** The size of the markers just outside `start`…`end`, or 0. */
  around(value: string, start: number, end: number): number;
  /**
   * The size of the markers at both ends of `text`, or 0. `before` and
   * `after` are the characters just outside it ('' at a line's edge).
   */
  inside(text: string, before?: string, after?: string): number;
  /** The marker to add between the characters `before` and `after`. */
  marker(before: string, after: string): string;
}

const BOLD: InlineWrap = {
  around: (value, start, end) =>
    value.slice(start - 2, start) === '**' && value.slice(end, end + 2) === '**' ? 2 : 0,
  inside: (text) => (text.length >= 4 && text.startsWith('**') && text.endsWith('**') ? 2 : 0),
  marker: () => '**',
};

/**
 * Italic is `_text_`, except next to a letter or digit: CommonMark doesn't
 * let `_` open or close inside a word, so `foo*bar*` uses `*`. Either one
 * comes off again; an odd run of `*` is italic, an even one bold. A `_`
 * counts as a marker only when it isn't inside a word (`foo_bar_baz`,
 * `__init__`), so unwrapping never deletes part of the text.
 */
const ITALIC: InlineWrap = {
  around(value, start, end) {
    if (
      value[start - 1] === '_' &&
      value[end] === '_' &&
      !WORD.test(value[start - 2] ?? '') &&
      !WORD.test(value[end + 1] ?? '')
    ) {
      return 1;
    }
    return runOf('*', value, start, -1) % 2 === 1 && runOf('*', value, end, 1) % 2 === 1 ? 1 : 0;
  },
  inside(text, before = '', after = '') {
    if (text.length < 2) return 0;
    if (text.startsWith('_') && text.endsWith('_')) {
      return text.length > 2 &&
        text[1] !== '_' &&
        text[text.length - 2] !== '_' &&
        !WORD.test(before) &&
        !WORD.test(after)
        ? 1
        : 0;
    }
    const lead = runOf('*', text, 0, 1);
    if (lead === text.length) return 0;
    return lead % 2 === 1 && runOf('*', text, text.length, -1) % 2 === 1 ? 1 : 0;
  },
  marker: (before, after) => (WORD.test(before) || WORD.test(after) ? '*' : '_'),
};

const INLINE_WRAPS: Readonly<Partial<Record<MarkdownCommand, InlineWrap>>> = {
  bold: BOLD,
  italic: ITALIC,
};

/** The line prefixes each family recognizes, so one replaces another. */
const HEADING = /^#{1,6}[ \t]+/;
const LIST = /^([ \t]*)(?:[-*+][ \t]+\[[ xX]\][ \t]+|[-*+][ \t]+|\d{1,9}[.)][ \t]+)/;
const QUOTE = /^>[ \t]?/;

interface LineRule {
  /** The prefix already on a line, which this command replaces or removes. */
  existing: RegExp;
  /** Whether a line already has this command's own prefix. */
  has(line: string): boolean;
  /** The prefix for the `index`th changed line. */
  prefix(index: number): string;
  /** Whether the prefix goes after the line's indentation. */
  indented: boolean;
}

const LINE_RULES: Readonly<Partial<Record<MarkdownCommand, LineRule>>> = {
  heading2: {
    existing: HEADING,
    has: (line) => /^##[ \t]+/.test(line) && !/^###/.test(line),
    prefix: () => '## ',
    indented: false,
  },
  heading3: {
    existing: HEADING,
    has: (line) => /^###[ \t]+/.test(line) && !/^####/.test(line),
    prefix: () => '### ',
    indented: false,
  },
  bulletList: {
    existing: LIST,
    // The lookahead also refuses more whitespace, so `-  [ ] task` can't pass by backtracking.
    has: (line) => /^[ \t]*[-*+][ \t]+(?![ \t]|\[[ xX]\][ \t])/.test(line),
    prefix: () => '- ',
    indented: true,
  },
  orderedList: {
    existing: LIST,
    has: (line) => /^[ \t]*\d{1,9}[.)][ \t]+/.test(line),
    prefix: (index) => `${index + 1}. `,
    indented: true,
  },
  taskList: {
    existing: LIST,
    has: (line) => /^[ \t]*[-*+][ \t]+\[[ xX]\][ \t]+/.test(line),
    prefix: () => '- [ ] ',
    indented: true,
  },
  quote: {
    existing: QUOTE,
    has: (line) => QUOTE.test(line),
    prefix: () => '> ',
    indented: false,
  },
};

/** The text of a line without its indentation and its existing prefix, and how long that prefix was. */
function splitLine(line: string, rule: LineRule): { indent: string; prefix: string; rest: string } {
  const indent = rule.indented ? (/^[ \t]*/.exec(line)?.[0] ?? '') : '';
  const body = line.slice(indent.length);
  const match = rule.existing.exec(rule.indented ? line : body);
  const prefixLength = match ? match[0].length - (rule.indented ? indent.length : 0) : 0;
  return { indent, prefix: body.slice(0, prefixLength), rest: body.slice(prefixLength) };
}

/** Adds, swaps or removes a line prefix on every line the selection touches. */
function lineEdit(value: string, start: number, end: number, rule: LineRule): MarkdownEdit {
  // lastIndexOf from -1 still looks at index 0, a newline the first line doesn't own.
  const from = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1;
  // A selection that ends at the start of a line doesn't take that line.
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const newline = value.indexOf('\n', last);
  const to = newline === -1 ? value.length : newline;
  const lines = value.slice(from, to).split('\n');
  const single = lines.length === 1;
  const changing = (line: string) => single || line.trim() !== '';
  const remove = lines.filter(changing).every((line) => rule.has(line));

  let index = 0;
  const caret = { old: 0, new: 0 };
  const next = lines.map((line, i) => {
    if (!changing(line)) return line;
    const { indent, prefix, rest } = splitLine(line, rule);
    const added = remove ? '' : rule.prefix(index++);
    if (i === 0) {
      caret.old = indent.length + prefix.length;
      caret.new = indent.length + added.length;
    }
    return `${indent}${added}${rest}`;
  });
  const text = next.join('\n');

  if (start === end && single) {
    const offset = Math.max(0, start - from - caret.old);
    const position = from + caret.new + offset;
    return { from, to, text, selectionStart: position, selectionEnd: position };
  }
  return { from, to, text, selectionStart: from, selectionEnd: from + text.length };
}

/** The block markers at the start of a line (heading, quote, list, task), which emphasis goes after. */
const BLOCK_PREFIX = /^[ \t]*(?:(?:#{1,6}|>|[-*+](?:[ \t]+\[[ xX]\])?|\d{1,9}[.)])[ \t]+)*/;

/**
 * Bold or italic across lines: emphasis can't span blocks, so each line's
 * text is wrapped on its own, after its heading, list or quote marker. They
 * come off when every non-blank line already has them.
 */
function multiLineInlineEdit(
  value: string,
  start: number,
  end: number,
  wrap: InlineWrap,
): MarkdownEdit {
  const atLineStart = start === 0 || value[start - 1] === '\n';
  const parts = value.slice(start, end).split('\n');
  const segments = parts.map((segment, i) => {
    const prefix = i > 0 || atLineStart ? (BLOCK_PREFIX.exec(segment)?.[0] ?? '') : '';
    const rest = segment.slice(prefix.length);
    const { lead, trail } = trimSelection(rest);
    // Only the selection's two ends touch text outside it.
    const before = i === 0 && prefix === '' && lead === '' ? (value[start - 1] ?? '') : '';
    const after = i === parts.length - 1 && trail === '' ? (value[end] ?? '') : '';
    const inner = rest.slice(lead.length, rest.length - trail.length);
    return { prefix, lead, trail, inner, before, after };
  });
  const remove = segments
    .filter((segment) => segment.inner !== '')
    .every(({ inner, before, after }) => wrap.inside(inner, before, after) > 0);
  const text = segments
    .map(({ prefix, lead, trail, inner, before, after }) => {
      if (inner === '') return `${prefix}${lead}${trail}`;
      const size = wrap.inside(inner, before, after);
      const marker = wrap.marker(before, after);
      const body = remove ? inner.slice(size, inner.length - size) : `${marker}${inner}${marker}`;
      return `${prefix}${lead}${body}${trail}`;
    })
    .join('\n');
  return { from: start, to: end, text, selectionStart: start, selectionEnd: start + text.length };
}

/** Wraps the selection in bold or italic markers, or unwraps it when it's already wrapped. */
function inlineEdit(value: string, start: number, end: number, wrap: InlineWrap): MarkdownEdit {
  const selected = value.slice(start, end);
  // The markers sit just outside the selection: **|bold|**.
  const outside = wrap.around(value, start, end);
  if (outside > 0) {
    const from = start - outside;
    return {
      from,
      to: end + outside,
      text: selected,
      selectionStart: from,
      selectionEnd: from + selected.length,
    };
  }
  // The selection holds the markers: |**bold**|.
  const inside = wrap.inside(selected, value[start - 1] ?? '', value[end] ?? '');
  if (inside > 0) {
    const text = selected.slice(inside, selected.length - inside);
    return { from: start, to: end, text, selectionStart: start, selectionEnd: start + text.length };
  }
  // Whitespace stays outside the markers: `**bold **` wouldn't render.
  const { lead, inner, trail } = trimSelection(selected);
  const marker = wrap.marker(
    lead ? ' ' : (value[start - 1] ?? ''),
    trail ? ' ' : (value[end] ?? ''),
  );
  const text = `${lead}${marker}${inner}${marker}${trail}`;
  const innerStart = start + lead.length + marker.length;
  return {
    from: start,
    to: end,
    text,
    selectionStart: innerStart,
    selectionEnd: innerStart + inner.length,
  };
}

/** A selection split into its leading whitespace, its text and its trailing whitespace. */
function trimSelection(selected: string): { lead: string; inner: string; trail: string } {
  // A linear scan: `/\s*$/` retries from every space in a long run (quadratic).
  let from = 0;
  let to = selected.length;
  while (from < to && /\s/.test(selected[from]!)) from++;
  while (to > from && /\s/.test(selected[to - 1]!)) to--;
  return {
    lead: selected.slice(0, from),
    inner: selected.slice(from, to),
    trail: selected.slice(to),
  };
}

/**
 * Inline code. Its fence is one backtick longer than any run inside, with a
 * space of padding when the code starts or ends with one (`` `` `a` `` ``),
 * so a backtick in the selection can't close it early. A span around or in
 * the selection comes off.
 */
function codeSpanEdit(value: string, start: number, end: number): MarkdownEdit {
  const selected = value.slice(start, end);
  // The fence sits just outside the selection, maybe past a space of padding.
  const pads = value[start - 1] === ' ' && value[end] === ' ' ? [1, 0] : [0];
  for (const pad of pads) {
    const size = runOf('`', value, start - pad, -1);
    // Only a run of the same length closes a span, so longer runs inside don't count.
    if (size > 0 && size === runOf('`', value, end + pad, 1) && !hasBacktickRun(selected, size)) {
      const from = start - pad - size;
      return {
        from,
        to: end + pad + size,
        text: selected,
        selectionStart: from,
        selectionEnd: from + selected.length,
      };
    }
  }
  // The selection holds the span: |`code`|.
  const size = runOf('`', selected, 0, 1);
  if (size > 0 && size < selected.length && runOf('`', selected, selected.length, -1) === size) {
    let text = selected.slice(size, selected.length - size);
    if (!hasBacktickRun(text, size)) {
      if (text.length >= 2 && text[0] === ' ' && text[text.length - 1] === ' ' && /\S/.test(text)) {
        text = text.slice(1, -1);
      }
      return {
        from: start,
        to: end,
        text,
        selectionStart: start,
        selectionEnd: start + text.length,
      };
    }
  }
  const { lead, inner, trail } = trimSelection(selected);
  const fence = '`'.repeat(longestBackticks(inner) + 1);
  const pad = inner.startsWith('`') || inner.endsWith('`') ? ' ' : '';
  const text = `${lead}${fence}${pad}${inner}${pad}${fence}${trail}`;
  const innerStart = start + lead.length + fence.length + pad.length;
  return {
    from: start,
    to: end,
    text,
    selectionStart: innerStart,
    selectionEnd: innerStart + inner.length,
  };
}

const FENCE_OPEN = /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/;

/** Whether `line` closes a block opened with `fence`. */
function closesFence(line: string, fence: string): boolean {
  const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
  return !!close && close[1]![0] === fence[0] && close[1]!.length >= fence.length;
}

/**
 * The fenced block whose body is exactly `start`…`end`, unfenced and left
 * selected, or `null`. The fence lines must really open and close that
 * block: a closing fence above and an opening one below don't count.
 */
function fenceAround(value: string, start: number, end: number): MarkdownEdit | null {
  if (start === end || value[start - 1] !== '\n' || value[end] !== '\n') return null;
  const openStart = start >= 2 ? value.lastIndexOf('\n', start - 2) + 1 : 0;
  const open = /^(`{3,})[^`\n]*$/.exec(value.slice(openStart, start - 1));
  const newline = value.indexOf('\n', end + 1);
  const closeEnd = newline === -1 ? value.length : newline;
  if (!open || !closesFence(value.slice(end + 1, closeEnd), open[1]!)) return null;
  // Outside any block before the opening line…
  let inside: string | null = null;
  for (const line of value.slice(0, openStart).split('\n')) {
    if (inside === null) inside = FENCE_OPEN.exec(line)?.[1] ?? null;
    else if (closesFence(line, inside)) inside = null;
  }
  // …and the block doesn't close before the selection ends.
  const text = value.slice(start, end);
  if (inside !== null || text.split('\n').some((line) => closesFence(line, open[1]!))) {
    return null;
  }
  return {
    from: openStart,
    to: closeEnd,
    text,
    selectionStart: openStart,
    selectionEnd: openStart + text.length,
  };
}

/**
 * Code: inline code on one line, a fenced block across lines. The fence is
 * longer than any run of backticks in the code. A block comes off whether
 * the whole of it or only its body is selected.
 */
function codeEdit(value: string, start: number, end: number): MarkdownEdit {
  const around = fenceAround(value, start, end);
  if (around) return around;
  const selected = value.slice(start, end);
  if (!selected.includes('\n')) return codeSpanEdit(value, start, end);
  const fenced = /^(`{3,})[^`\n]*\n([\s\S]*)\n(`{3,})[ \t]*$/.exec(selected);
  if (fenced && fenced[3]!.length >= fenced[1]!.length) {
    const text = fenced[2]!;
    return { from: start, to: end, text, selectionStart: start, selectionEnd: start + text.length };
  }
  const before = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
  const after = end < value.length && value[end] !== '\n' ? '\n' : '';
  const body = selected.replace(/\n$/, '');
  const fence = '`'.repeat(Math.max(3, longestBackticks(body) + 1));
  const text = `${before}${fence}\n${body}\n${fence}${after}`;
  const bodyStart = start + before.length + fence.length + 1;
  return {
    from: start,
    to: end,
    text,
    selectionStart: bodyStart,
    selectionEnd: bodyStart + body.length,
  };
}

/** A link around the selection, with the URL selected; a selected URL becomes the link's target. */
function linkEdit(value: string, start: number, end: number, url: string): MarkdownEdit {
  const selected = value.slice(start, end);
  const target = /^(\s*)((?:https?:\/\/|mailto:)\S+)(\s*)$/i.exec(selected);
  if (target) {
    const [, lead, href, trail] = target;
    const text = `${lead}[](${href})${trail}`;
    const caret = start + lead!.length + 1;
    return { from: start, to: end, text, selectionStart: caret, selectionEnd: caret };
  }
  if (selected === '') {
    const text = `[](${url})`;
    return { from: start, to: end, text, selectionStart: start + 1, selectionEnd: start + 1 };
  }
  const text = `[${selected}](${url})`;
  const urlStart = start + selected.length + 3;
  return {
    from: start,
    to: end,
    text,
    selectionStart: urlStart,
    selectionEnd: urlStart + url.length,
  };
}

/**
 * The edit a command makes to `value` with `start`…`end` selected. Bold,
 * italic and inline code wrap the selection (or unwrap it when it's already
 * wrapped); across lines, bold and italic wrap each line's text after its
 * block marker, and code is a fenced block. Headings, lists, the
 * checklist and quotes add their prefix to every line the selection touches,
 * replace another heading or list prefix, or come off when every line
 * already has it. A link wraps the selection and selects the URL to type.
 */
export function markdownEdit(
  value: string,
  start: number,
  end: number,
  command: MarkdownCommand,
  options: MarkdownEditOptions = {},
): MarkdownEdit {
  const from = Math.max(0, Math.min(start, end, value.length));
  const to = Math.min(value.length, Math.max(start, end));
  if (!isMarkdownCommand(command)) {
    return { from, to, text: value.slice(from, to), selectionStart: from, selectionEnd: to };
  }
  if (command === 'code') return codeEdit(value, from, to);
  if (command === 'link')
    return linkEdit(value, from, to, options.linkUrl || MARKDOWN_LABELS.linkUrl);
  const wrap = INLINE_WRAPS[command];
  if (wrap && value.slice(from, to).includes('\n')) {
    return multiLineInlineEdit(value, from, to, wrap);
  }
  if (wrap) return inlineEdit(value, from, to, wrap);
  return lineEdit(value, from, to, LINE_RULES[command]!);
}

/** `value` with an edit applied. */
export function applyMarkdownEditToText(value: string, edit: MarkdownEdit): string {
  return value.slice(0, edit.from) + edit.text + value.slice(edit.to);
}

/** Replaces the selection through the browser's editing commands. Returns whether the browser did it. */
function insertWithBrowser(textarea: HTMLTextAreaElement, text: string): boolean {
  try {
    const doc = textarea.ownerDocument;
    if (text !== '') return doc.execCommand('insertText', false, text);
    return textarea.selectionStart === textarea.selectionEnd || doc.execCommand('delete', false);
  } catch {
    return false;
  }
}

/**
 * Applies an edit to a Textarea as typing would: through `insertText`, so it
 * joins the undo history and fires `input`. Where the browser can't, it sets
 * the value and fires `input` itself.
 */
export function applyMarkdownEdit(textarea: HTMLTextAreaElement, edit: MarkdownEdit): void {
  const expected = applyMarkdownEditToText(textarea.value, edit);
  textarea.focus({ preventScroll: true });
  textarea.setSelectionRange(edit.from, edit.to);
  if (!insertWithBrowser(textarea, edit.text) || textarea.value !== expected) {
    textarea.value = expected;
    textarea.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }),
    );
  }
  textarea.setSelectionRange(edit.selectionStart, edit.selectionEnd);
}

/**
 * Runs a command on a Textarea's selection. Does nothing to a disabled or
 * read-only Textarea. Returns whether it made an edit.
 */
export function runMarkdownCommand(
  textarea: HTMLTextAreaElement,
  command: MarkdownCommand,
  options: MarkdownEditOptions = {},
): boolean {
  if (textarea.disabled || textarea.readOnly || !isMarkdownCommand(command)) {
    return false;
  }
  applyMarkdownEdit(
    textarea,
    markdownEdit(textarea.value, textarea.selectionStart, textarea.selectionEnd, command, options),
  );
  return true;
}

// ---------------------------------------------------------------------------
// Keyboard

const BUTTON = '[data-part="button"]';

/** Moves focus to the toolbar's tab stop. Returns the button it focused. */
export function focusMarkdownToolbar(toolbar: Element): HTMLElement | null {
  syncRovingTabIndex(toolbar, BUTTON);
  const stop = toolbar.querySelector<HTMLElement>(`${BUTTON}[tabindex="0"]`);
  stop?.focus();
  return stop;
}

/** Options for the keydown handlers. */
export interface MarkdownKeydownOptions extends MarkdownEditOptions {
  /** The shortcuts in effect, from {@link resolveMarkdownShortcuts}. */
  shortcuts: Readonly<Record<MarkdownShortcutAction, string | null>>;
  /** Whether ⌘ is the platform's `mod`. @defaultValue the page's platform */
  apple?: boolean;
}

/**
 * The source Textarea's keydown: a command's shortcut runs it and the
 * toolbar's moves focus there. A handled key goes no further, so a page-wide
 * shortcut on the same keys (Spotlight's ⌘K) doesn't fire as well. Returns
 * the action it handled, or `null`.
 */
export function markdownEditorKeydown(
  event: KeyboardEvent,
  textarea: HTMLTextAreaElement,
  toolbar: Element | null | undefined,
  options: MarkdownKeydownOptions,
): MarkdownShortcutAction | null {
  const action = markdownShortcutAction(event, options.shortcuts, options.apple);
  if (action === null) return null;
  if (action === 'focusToolbar') {
    if (!toolbar || !focusMarkdownToolbar(toolbar)) return null;
  } else if (!runMarkdownCommand(textarea, action, options)) {
    return null;
  }
  event.preventDefault();
  event.stopPropagation();
  return action;
}

/**
 * The toolbar's keydown: arrows, Home and End move between buttons (roving
 * focus, one tab stop), Escape returns to the Textarea, and a command's
 * shortcut runs it there. Returns whether it handled the key.
 */
export function markdownToolbarKeydown(
  event: KeyboardEvent,
  toolbar: Element,
  textarea: HTMLTextAreaElement | null | undefined,
  options: MarkdownKeydownOptions,
): boolean {
  if (rovingKeydown(event, toolbar, BUTTON)) return true;
  if (!textarea) return false;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    textarea.focus();
    return true;
  }
  const action = markdownShortcutAction(event, options.shortcuts, options.apple);
  if (action === null || action === 'focusToolbar') return false;
  if (!runMarkdownCommand(textarea, action, options)) return false;
  event.preventDefault();
  event.stopPropagation();
  return true;
}

// ---------------------------------------------------------------------------
// Split mode

/** Scrolls `target` to the same proportion of its range as `source`. */
export function syncMarkdownScroll(source: Element, target: Element): void {
  const range = source.scrollHeight - source.clientHeight;
  const ratio = range > 0 ? source.scrollTop / range : 0;
  target.scrollTop = Math.round(ratio * Math.max(0, target.scrollHeight - target.clientHeight));
}

/** A running {@link linkMarkdownScroll}: call it to stop. */
export interface MarkdownScrollLink {
  (): void;
  /** Scrolls the preview level with the source, as after an edit, without the source following back. */
  sync(): void;
}

/**
 * Scrolls the source and the preview together, both ways, by proportion.
 * The scroll one side causes in the other isn't echoed back. Returns a
 * function that stops it, whose `sync()` levels the preview with the source
 * after an edit changes its height.
 */
export function linkMarkdownScroll(source: Element, preview: Element): MarkdownScrollLink {
  const expected = new Map<Element, number>();
  const push = (from: Element, to: Element) => {
    const before = to.scrollTop;
    syncMarkdownScroll(from, to);
    if (to.scrollTop !== before) expected.set(to, to.scrollTop);
  };
  const follow = (from: Element, to: Element) => () => {
    // A pane with nothing to scroll has no position to share: its scroll is
    // the layout clamping it, as when an edit shortens the preview.
    if (from.scrollHeight <= from.clientHeight) {
      expected.delete(from);
      return;
    }
    const echo = expected.get(from);
    if (echo !== undefined) {
      expected.delete(from);
      if (Math.abs(from.scrollTop - echo) <= 1) return;
    }
    push(from, to);
  };
  const fromSource = follow(source, preview);
  const fromPreview = follow(preview, source);
  source.addEventListener('scroll', fromSource, { passive: true });
  preview.addEventListener('scroll', fromPreview, { passive: true });
  const stop = () => {
    source.removeEventListener('scroll', fromSource);
    preview.removeEventListener('scroll', fromPreview);
  };
  return Object.assign(stop, { sync: () => push(source, preview) });
}
