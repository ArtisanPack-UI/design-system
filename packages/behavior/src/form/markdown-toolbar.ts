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

const INLINE_MARKERS: Readonly<Partial<Record<MarkdownCommand, string>>> = {
  bold: '**',
  italic: '_',
  code: '`',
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
    has: (line) => /^[ \t]*[-*+][ \t]+(?!\[[ xX]\][ \t])/.test(line),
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
  const from = value.lastIndexOf('\n', start - 1) + 1;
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
  marker: string,
): MarkdownEdit {
  const size = marker.length;
  const atLineStart = start === 0 || value[start - 1] === '\n';
  const segments = value
    .slice(start, end)
    .split('\n')
    .map((segment, i) => {
      const prefix = i > 0 || atLineStart ? (BLOCK_PREFIX.exec(segment)?.[0] ?? '') : '';
      const rest = segment.slice(prefix.length);
      const lead = /^\s*/.exec(rest)![0];
      const trail = rest.length > lead.length ? /\s*$/.exec(rest)![0] : '';
      return { prefix, lead, trail, inner: rest.slice(lead.length, rest.length - trail.length) };
    });
  const filled = segments.filter((segment) => segment.inner !== '');
  const remove = filled.every(
    ({ inner }) => inner.length >= size * 2 && inner.startsWith(marker) && inner.endsWith(marker),
  );
  const text = segments
    .map(({ prefix, lead, trail, inner }) => {
      if (inner === '') return `${prefix}${lead}${trail}`;
      const body = remove ? inner.slice(size, inner.length - size) : `${marker}${inner}${marker}`;
      return `${prefix}${lead}${body}${trail}`;
    })
    .join('\n');
  return { from: start, to: end, text, selectionStart: start, selectionEnd: start + text.length };
}

/** Wraps the selection in a marker, or unwraps it when it's already wrapped. */
function inlineEdit(value: string, start: number, end: number, marker: string): MarkdownEdit {
  const selected = value.slice(start, end);
  const size = marker.length;
  // The marker sits just outside the selection: **|bold|**.
  if (value.slice(start - size, start) === marker && value.slice(end, end + size) === marker) {
    const from = start - size;
    return {
      from,
      to: end + size,
      text: selected,
      selectionStart: from,
      selectionEnd: from + selected.length,
    };
  }
  // The selection holds the markers: |**bold**|.
  if (selected.length >= size * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
    const text = selected.slice(size, selected.length - size);
    return { from: start, to: end, text, selectionStart: start, selectionEnd: start + text.length };
  }
  // Whitespace stays outside the markers: `**bold **` wouldn't render.
  const lead = /^\s*/.exec(selected)![0];
  const trail = selected.length > lead.length ? /\s*$/.exec(selected)![0] : '';
  const inner = selected.slice(lead.length, selected.length - trail.length);
  const text = `${lead}${marker}${inner}${marker}${trail}`;
  const innerStart = start + lead.length + size;
  return {
    from: start,
    to: end,
    text,
    selectionStart: innerStart,
    selectionEnd: innerStart + inner.length,
  };
}

/** Code: inline backticks on one line, a fenced block across lines. */
function codeEdit(value: string, start: number, end: number): MarkdownEdit {
  const selected = value.slice(start, end);
  if (!selected.includes('\n')) return inlineEdit(value, start, end, '`');
  const fenced = /^```[^\n]*\n([\s\S]*)\n```$/.exec(selected);
  if (fenced) {
    const text = fenced[1]!;
    return { from: start, to: end, text, selectionStart: start, selectionEnd: start + text.length };
  }
  const before = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
  const after = end < value.length && value[end] !== '\n' ? '\n' : '';
  const body = selected.replace(/\n$/, '');
  const text = `${before}\`\`\`\n${body}\n\`\`\`${after}`;
  const bodyStart = start + before.length + 4;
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
  if (command === 'link') return linkEdit(value, from, to, options.linkUrl || 'url');
  const marker = INLINE_MARKERS[command];
  if (marker && value.slice(from, to).includes('\n')) {
    return multiLineInlineEdit(value, from, to, marker);
  }
  if (marker) return inlineEdit(value, from, to, marker);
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

/**
 * Scrolls the source and the preview together, both ways, by proportion.
 * The scroll one side causes in the other isn't echoed back. Returns a
 * function that stops it.
 */
export function linkMarkdownScroll(source: Element, preview: Element): () => void {
  const expected = new Map<Element, number>();
  const follow = (from: Element, to: Element) => () => {
    const echo = expected.get(from);
    if (echo !== undefined) {
      expected.delete(from);
      if (Math.abs(from.scrollTop - echo) <= 1) return;
    }
    const before = to.scrollTop;
    syncMarkdownScroll(from, to);
    if (to.scrollTop !== before) expected.set(to, to.scrollTop);
  };
  const fromSource = follow(source, preview);
  const fromPreview = follow(preview, source);
  source.addEventListener('scroll', fromSource, { passive: true });
  preview.addEventListener('scroll', fromPreview, { passive: true });
  return () => {
    source.removeEventListener('scroll', fromSource);
    preview.removeEventListener('scroll', fromPreview);
  };
}
