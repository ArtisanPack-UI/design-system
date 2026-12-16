/**
 * The Markdown toolbar's engine (#157): the edits each command makes, the
 * toolbar and shortcut options, and key matching.
 */
import {
  applyMarkdownEditToText,
  MARKDOWN_TOOLBAR,
  MARKDOWN_TOOLBAR_COMMANDS,
  MARKDOWN_TOOLBAR_SHORTCUTS,
  markdownEdit,
  markdownShortcutAction,
  markdownShortcutAria,
  markdownShortcutKeys,
  matchesMarkdownShortcut,
  resolveMarkdownShortcuts,
  resolveMarkdownToolbar,
  type MarkdownCommand,
} from '../src/form/markdown-toolbar';
import { MARKDOWN_LABELS } from '../src/data/markdown';
import { resolveIcon } from '../src/icons';

/**
 * Runs a command on text where `«` and `»` mark the selection (`|` a caret),
 * and returns the result marked the same way.
 */
function edit(marked: string, command: MarkdownCommand, linkUrl?: string): string {
  const caret = marked.indexOf('|');
  const start = caret !== -1 ? caret : marked.indexOf('«');
  const end = caret !== -1 ? caret : marked.indexOf('»') - 1;
  const value = caret !== -1 ? marked.replace('|', '') : marked.replace('«', '').replace('»', '');
  const result = markdownEdit(value, start, end, command, { linkUrl });
  const text = applyMarkdownEditToText(value, result);
  if (result.selectionStart === result.selectionEnd) {
    return `${text.slice(0, result.selectionStart)}|${text.slice(result.selectionStart)}`;
  }
  return `${text.slice(0, result.selectionStart)}«${text.slice(result.selectionStart, result.selectionEnd)}»${text.slice(result.selectionEnd)}`;
}

/** A keydown as the browser reports it. */
function key(
  init: Partial<
    Pick<
      KeyboardEvent,
      'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'isComposing'
    >
  > & {
    altGraph?: boolean;
  },
): KeyboardEvent {
  return {
    key: '',
    code: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    isComposing: false,
    ...init,
    getModifierState: (name: string) => name === 'AltGraph' && Boolean(init.altGraph),
  } as unknown as KeyboardEvent;
}

describe('markdownEdit: inline commands', () => {
  it('wraps the selection and keeps it selected inside the markers', () => {
    expect(edit('Bring «photo ID» today', 'bold')).toBe('Bring **«photo ID»** today');
    expect(edit('Bring «photo ID» today', 'italic')).toBe('Bring _«photo ID»_ today');
    expect(edit('Ask about «heating»', 'code')).toBe('Ask about `«heating»`');
  });

  it('puts the caret between empty markers', () => {
    expect(edit('Say |', 'bold')).toBe('Say **|**');
    expect(edit('|', 'code')).toBe('`|`');
  });

  it('unwraps when the markers sit around or inside the selection', () => {
    expect(edit('Bring **«photo ID»** today', 'bold')).toBe('Bring «photo ID» today');
    expect(edit('Bring «**photo ID**» today', 'bold')).toBe('Bring «photo ID» today');
    expect(edit('_«soon»_', 'italic')).toBe('«soon»');
  });

  it('keeps surrounding whitespace outside the markers', () => {
    expect(edit('Bring« photo ID »today', 'bold')).toBe('Bring **«photo ID»** today');
  });

  it('marks each line on its own across lines, after its block marker, and unmarks them', () => {
    expect(edit('«## Viewing\n\n- [ ] Measure room\n> Quote »', 'bold')).toBe(
      '«## **Viewing**\n\n- [ ] **Measure room**\n> **Quote** »',
    );
    expect(edit('«## **Viewing**\n\n- [ ] **Measure room**»', 'bold')).toBe(
      '«## Viewing\n\n- [ ] Measure room»',
    );
    expect(edit('Bring «photo ID\nand proof»', 'italic')).toBe('Bring «_photo ID_\n_and proof_»');
  });

  it('fences code across lines, on lines of its own, and unfences it', () => {
    expect(edit('Run:«npm ci\nnpm test»', 'code')).toBe('Run:\n```\n«npm ci\nnpm test»\n```');
    expect(edit('«```\nnpm ci\nnpm test\n```»', 'code')).toBe('«npm ci\nnpm test»');
  });
});

describe('markdownEdit: delimiters that render', () => {
  it('italicizes part of a word with *, which CommonMark allows inside a word', () => {
    expect(edit('«foo»bar', 'italic')).toBe('*«foo»*bar');
    expect(edit('foo«bar»', 'italic')).toBe('foo*«bar»*');
    expect(edit('re«a»d', 'italic')).toBe('re*«a»*d');
    expect(edit('«foo\nbar»baz', 'italic')).toBe('«_foo_\n*bar*»baz');
  });

  it('never reads an underscore inside a word as an italic marker', () => {
    expect(edit('foo_«bar»_baz', 'italic')).toBe('foo_*«bar»*_baz');
    expect(edit('foo«_bar_»baz', 'italic')).toBe('foo*«_bar_»*baz');
    expect(edit('a _«b»_ c', 'italic')).toBe('a «b» c');
    expect(edit('a «_b_» c', 'italic')).toBe('a «b» c');
    expect(edit('x __«y»__ z', 'italic')).toBe('x __*«y»*__ z');
    expect(edit('x «__y__» z', 'italic')).toBe('x _«__y__»_ z');
  });

  it('toggles italic off whichever marker it has, and leaves bold alone', () => {
    expect(edit('foo*«bar»*', 'italic')).toBe('foo«bar»');
    expect(edit('«*foo*»bar', 'italic')).toBe('«foo»bar');
    expect(edit('***«both»***', 'italic')).toBe('**«both»**');
    expect(edit('**«bold»**', 'italic')).toBe('**_«bold»_**');
    expect(edit('«*foo*\n_bar_»', 'italic')).toBe('«foo\nbar»');
  });

  it('fences inline code past the backticks it holds, and unfences it', () => {
    expect(edit('«a`b»', 'code')).toBe('``«a`b»``');
    expect(edit('«`a»', 'code')).toBe('`` «`a» ``');
    expect(edit('«`tick`»', 'code')).toBe('«tick»');
    expect(edit('`` «`tick`» ``', 'code')).toBe('«`tick`»');
    expect(edit('«`` `tick` ``»', 'code')).toBe('«`tick`»');
    expect(edit('«`a`b`»', 'code')).toBe('`` «`a`b`» ``');
  });

  it('unwraps inline code whose longer backtick runs could not close it', () => {
    expect(edit('`«a``b»`', 'code')).toBe('«a``b»');
    expect(edit('«`a``b`»', 'code')).toBe('«a``b»');
  });

  it('sizes fences for very long selections without overflowing the stack', () => {
    const long = 'a`'.repeat(150000);
    expect(() => markdownEdit(long, 0, long.length, 'code')).not.toThrow();
    expect(markdownEdit(long, 0, long.length, 'code').text.startsWith('``')).toBe(true);
  });

  it('leaves a paragraph between two blocks as it is, instead of merging them', () => {
    const between = '```\na\n```\n«paragraph»\n```\nb\n```';
    expect(edit(between, 'code')).toBe('```\na\n```\n`«paragraph»`\n```\nb\n```');
    expect(edit('```\na\n```\n```\n«b»\n```', 'code')).toBe('```\na\n```\n«b»');
    expect(edit('```\n«a\n```\nb»\n```', 'code')).not.toBe('«a\n```\nb»');
  });

  it('fences a block past the fences it holds', () => {
    expect(edit('«```\nx\n```\nmore»', 'code')).toBe('````\n«```\nx\n```\nmore»\n````');
  });

  it('unfences the body a fence leaves selected, so Code toggles', () => {
    const fenced = edit('Run:«npm ci\nnpm test»', 'code');
    expect(fenced).toBe('Run:\n```\n«npm ci\nnpm test»\n```');
    expect(edit(fenced, 'code')).toBe('Run:\n«npm ci\nnpm test»');
    expect(edit('```js\n«x»\n```', 'code')).toBe('«x»');
  });
});

describe('markdownEdit: line commands', () => {
  it('prefixes the line and keeps the caret in its text', () => {
    expect(edit('Viewing| checklist', 'heading2')).toBe('## Viewing| checklist');
    expect(edit('Mea|sure the room', 'taskList')).toBe('- [ ] Mea|sure the room');
    expect(edit('Runs 30 minutes|', 'quote')).toBe('> Runs 30 minutes|');
    expect(edit('|', 'bulletList')).toBe('- |');
  });

  it('swaps one heading level or list type for another', () => {
    expect(edit('### Viewing| checklist', 'heading2')).toBe('## Viewing| checklist');
    expect(edit('## Viewing| checklist', 'heading3')).toBe('### Viewing| checklist');
    expect(edit('- Measure| the room', 'taskList')).toBe('- [ ] Measure| the room');
    expect(edit('- [x] Measure| the room', 'orderedList')).toBe('1. Measure| the room');
    expect(edit('3. Measure| the room', 'bulletList')).toBe('- Measure| the room');
  });

  it('removes the prefix when the line already has it', () => {
    expect(edit('## Viewing| checklist', 'heading2')).toBe('Viewing| checklist');
    expect(edit('- [ ] Measure| the room', 'taskList')).toBe('Measure| the room');
    expect(edit('- Measure| the room', 'bulletList')).toBe('Measure| the room');
    expect(edit('> Runs| 30 minutes', 'quote')).toBe('Runs| 30 minutes');
  });

  it('changes every selected line, numbers an ordered list and skips blank lines', () => {
    expect(edit('«Confirm time\n\nMeasure room\nAsk about heat»', 'orderedList')).toBe(
      '«1. Confirm time\n\n2. Measure room\n3. Ask about heat»',
    );
    expect(edit('Intro\nCon«firm time\nMeasure ro»om\nOutro', 'bulletList')).toBe(
      'Intro\n«- Confirm time\n- Measure room»\nOutro',
    );
  });

  it('removes a prefix only when every selected line has it', () => {
    expect(edit('«- Confirm\nMeasure»', 'bulletList')).toBe('«- Confirm\n- Measure»');
    expect(edit('«- Confirm\n- Measure»', 'bulletList')).toBe('«Confirm\nMeasure»');
  });

  it("leaves a selection's trailing line break out", () => {
    expect(edit('«Confirm\n»Measure', 'quote')).toBe('«> Confirm»\nMeasure');
  });

  it('starts the first line at 0 even when it is empty', () => {
    expect(edit('|\nhello', 'heading2')).toBe('## |\nhello');
    expect(edit('|\nhello', 'bulletList')).toBe('- |\nhello');
    expect(edit('|\nhello', 'taskList')).toBe('- [ ] |\nhello');
    expect(edit('|\nhello', 'quote')).toBe('> |\nhello');
  });

  it('reads a task with extra space before its box as a task, not a bullet', () => {
    expect(edit('-  [ ] Task|', 'bulletList')).toBe('- Task|');
    expect(edit('-\t[ ] Task|', 'bulletList')).toBe('- Task|');
    expect(edit('-  [x] Task|', 'taskList')).toBe('Task|');
    expect(edit('-  Item|', 'bulletList')).toBe('Item|');
  });

  it('keeps list indentation', () => {
    expect(edit('- Parent\n  Child|', 'bulletList')).toBe('- Parent\n  - Child|');
  });
});

describe('markdownEdit: unknown commands', () => {
  it('leaves the text and selection as they are', () => {
    expect(edit('Keep «this»', 'constructor' as MarkdownCommand)).toBe('Keep «this»');
  });
});

describe('markdownEdit: links', () => {
  it('wraps the text and selects the URL to type over', () => {
    expect(edit('See «the listing»', 'link')).toBe('See [the listing](«url»)');
  });

  it('turns a selected URL into the target and puts the caret in the text', () => {
    expect(edit('«https://example.com/a»', 'link')).toBe('[|](https://example.com/a)');
    expect(edit('See« https://example.com/a »now', 'link')).toBe(
      'See [|](https://example.com/a) now',
    );
  });

  it('inserts an empty link at a caret and uses the translated placeholder', () => {
    expect(edit('See |', 'link')).toBe('See [|](url)');
    expect(edit('«Voir»', 'link', 'adresse')).toBe('[Voir](«adresse»)');
  });
});

describe('the toolbar options', () => {
  it('has an icon in the registry and a label for every command', () => {
    for (const [command, { icon }] of Object.entries(MARKDOWN_TOOLBAR_COMMANDS)) {
      expect(resolveIcon(icon), icon).toBeDefined();
      expect(MARKDOWN_LABELS[command as MarkdownCommand]).toBeTruthy();
    }
  });

  it('resolves the default, none and a custom list without stray dividers', () => {
    expect(resolveMarkdownToolbar(undefined)).toEqual(MARKDOWN_TOOLBAR);
    expect(resolveMarkdownToolbar(true)).toEqual(MARKDOWN_TOOLBAR);
    expect(resolveMarkdownToolbar('default')).toEqual(MARKDOWN_TOOLBAR);
    expect(resolveMarkdownToolbar(false)).toEqual([]);
    expect(resolveMarkdownToolbar('none')).toEqual([]);
    expect(resolveMarkdownToolbar(['bold', '|', '|'])).toEqual(['bold']);
    expect(resolveMarkdownToolbar(['|', 'strike', '|'])).toEqual([]);
    expect(resolveMarkdownToolbar(['bold', 'constructor', 'toString', '__proto__'])).toEqual([
      'bold',
    ]);
    expect(resolveMarkdownToolbar(['|', 'bold', 'strike', '|', '|', 'link', '|'])).toEqual([
      'bold',
      '|',
      'link',
    ]);
  });

  it('remaps and turns off shortcuts, keeping the rest', () => {
    const shortcuts = resolveMarkdownShortcuts({
      link: false,
      bold: 'ctrl+shift+b',
      code: '',
      quote: null,
      italic: undefined,
      unknown: 'mod+u',
    } as never);
    expect(shortcuts.link).toBeNull();
    expect(shortcuts.code).toBeNull();
    expect(shortcuts.quote).toBeNull();
    expect(shortcuts.bold).toBe('ctrl+shift+b');
    expect(shortcuts.italic).toBe(MARKDOWN_TOOLBAR_SHORTCUTS.italic);
    expect(shortcuts).not.toHaveProperty('unknown');
    const inherited = resolveMarkdownShortcuts(
      JSON.parse('{"constructor": "mod+u", "toString": "mod+j", "__proto__": "mod+y"}'),
    );
    expect(Object.keys(inherited).sort()).toEqual(Object.keys(MARKDOWN_TOOLBAR_SHORTCUTS).sort());
  });

  it('keeps the defaults off keys browsers and the OS reserve', () => {
    const defaults = Object.values(MARKDOWN_TOOLBAR_SHORTCUTS);
    for (const reserved of ['mod+shift+c', 'mod+shift+3', 'mod+shift+4', 'mod+shift+5', 'mod+h']) {
      expect(defaults).not.toContain(reserved);
    }
    expect(MARKDOWN_TOOLBAR_SHORTCUTS.focusToolbar).not.toMatch(/f\d+/i);
    expect(new Set(defaults).size).toBe(defaults.length);
  });

  it('spells shortcuts for aria-keyshortcuts and tooltips', () => {
    expect(markdownShortcutAria('mod+b')).toBe('Meta+B Control+B');
    expect(markdownShortcutAria('alt+shift+t')).toBe('Alt+Shift+T');
    expect(markdownShortcutAria(null)).toBeUndefined();
    expect(markdownShortcutKeys('mod+alt+2', true)).toEqual(['⌘', '⌥', '2']);
    expect(markdownShortcutKeys('mod+shift+8')).toEqual(['Ctrl', 'Shift', '8']);
    expect(markdownShortcutKeys(null)).toEqual([]);
  });
});

describe('matchesMarkdownShortcut', () => {
  it('maps mod to ⌘ on Apple platforms and Ctrl elsewhere', () => {
    expect(matchesMarkdownShortcut(key({ key: 'b', metaKey: true }), 'mod+b', true)).toBe(true);
    expect(matchesMarkdownShortcut(key({ key: 'b', ctrlKey: true }), 'mod+b', true)).toBe(false);
    expect(matchesMarkdownShortcut(key({ key: 'b', ctrlKey: true }), 'mod+b', false)).toBe(true);
  });

  it('needs every modifier to match exactly', () => {
    expect(
      matchesMarkdownShortcut(key({ key: 'B', ctrlKey: true, shiftKey: true }), 'mod+b', false),
    ).toBe(false);
    expect(matchesMarkdownShortcut(key({ key: 'b' }), 'mod+b', false)).toBe(false);
  });

  it('matches by physical key when a modifier changes the character', () => {
    // ⇧8 types *, ⌥2 types ™ on a Mac, ⇧. types >, ⌥⇧T types ˇ.
    const star = key({ key: '*', code: 'Digit8', ctrlKey: true, shiftKey: true });
    expect(matchesMarkdownShortcut(star, 'mod+shift+8', false)).toBe(true);
    const tm = key({ key: '™', code: 'Digit2', metaKey: true, altKey: true });
    expect(matchesMarkdownShortcut(tm, 'mod+alt+2', true)).toBe(true);
    const gt = key({ key: '>', code: 'Period', ctrlKey: true, shiftKey: true });
    expect(matchesMarkdownShortcut(gt, 'mod+shift+.', false)).toBe(true);
    const caron = key({ key: 'ˇ', code: 'KeyT', altKey: true, shiftKey: true });
    expect(matchesMarkdownShortcut(caron, 'alt+shift+t', true)).toBe(true);
  });

  it('never fires on AltGr or while composing', () => {
    const altGr = key({ key: '²', code: 'Digit2', ctrlKey: true, altKey: true, altGraph: true });
    expect(matchesMarkdownShortcut(altGr, 'mod+alt+2', false)).toBe(false);
    const composing = key({ key: 'b', ctrlKey: true, isComposing: true });
    expect(matchesMarkdownShortcut(composing, 'mod+b', false)).toBe(false);
  });

  it('finds the action, skipping shortcuts that are off', () => {
    const shortcuts = resolveMarkdownShortcuts({ link: false });
    expect(markdownShortcutAction(key({ key: 'b', ctrlKey: true }), shortcuts, false)).toBe('bold');
    expect(markdownShortcutAction(key({ key: 'k', ctrlKey: true }), shortcuts, false)).toBeNull();
    expect(
      markdownShortcutAction(
        key({ key: 'T', code: 'KeyT', altKey: true, shiftKey: true }),
        shortcuts,
        false,
      ),
    ).toBe('focusToolbar');
  });
});

describe('markdownEdit: long selections', () => {
  it('trims whitespace and unwraps code in linear time', () => {
    const spaces = ' '.repeat(200000) + 'x';
    let started = performance.now();
    const bold = markdownEdit(spaces, 0, spaces.length, 'bold');
    expect(performance.now() - started).toBeLessThan(200);
    expect(bold.text).toBe(' '.repeat(200000) + '**x**');

    const code = '` ' + 'a'.repeat(200000) + 'x`';
    started = performance.now();
    const unwrapped = markdownEdit(code, 0, code.length, 'code');
    expect(performance.now() - started).toBeLessThan(200);
    expect(unwrapped.text).toBe(' ' + 'a'.repeat(200000) + 'x');
  });
});
