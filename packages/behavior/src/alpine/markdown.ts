/**
 * The `apuiMarkdown` Alpine component (#65), for Markdown's write and split
 * modes in a plain form (no `wire:model`). It holds the selected tab and the
 * source both Textareas bind to (`x-model="source"`), and renders the draft
 * with `renderMarkdown`, the same HTML the server's commonmark renderer
 * writes, so Preview and Split show what's being typed:
 *
 *   <div class="apui-markdown" x-data="apuiMarkdown({ view: 'write', source: '…', sanitize: true })">
 *     …<textarea name="notes" x-model="source"></textarea>…
 *     <div data-scope="markdown" data-part="preview" x-html="html">…server HTML…</div>
 *   </div>
 *
 * Nothing renders while only the Write tab shows.
 *
 * It also drives the formatting toolbar (#157) in every Livewire setup,
 * `wire:model` included: the toolbar part calls `run()` from its buttons and
 * `toolbarKeydown()` on keydown, each source Textarea calls
 * `editorKeydown()`, and in split mode the source and the preview scroll
 * together. The toolbar is the root's `[data-scope="markdown"][data-part="toolbar"]`,
 * or `x-ref="toolbar"` on this component when a slot moves it out of the root.
 *
 *   <div data-scope="markdown" data-part="toolbar" role="toolbar" x-on:keydown="toolbarKeydown($event)">
 *     <button type="button" data-part="button" data-command="bold"
 *       x-on:pointerdown.prevent x-on:click="run('bold')">…</button>
 *   </div>
 *   <div data-scope="markdown" data-part="editor">
 *     <textarea x-model="source" x-on:keydown="editorKeydown($event)"></textarea>
 *   </div>
 */
import { renderMarkdown, type MarkdownMode } from '../data/markdown';
import {
  linkMarkdownScroll,
  markdownEditorKeydown,
  markdownToolbarKeydown,
  resolveMarkdownShortcuts,
  runMarkdownCommand,
  type MarkdownCommand,
  type MarkdownKeydownOptions,
  type MarkdownScrollLink,
  type MarkdownShortcuts,
} from '../form/markdown-toolbar';
import { keepRovingTabIndex } from '../form/roving';

/** Options for `apuiMarkdown`. */
export interface MarkdownAlpineOptions {
  /** The selected tab. @defaultValue `'write'` */
  view?: MarkdownMode;
  /** The Markdown. */
  source?: string;
  /** Escape raw HTML (the default), or keep the allowlisted tags. @defaultValue `true` */
  sanitize?: boolean;
  /** The toolbar's shortcuts: the defaults with these changes, `false` turning one off. */
  shortcuts?: MarkdownShortcuts;
  /** The placeholder URL a new link gets. Translate it. @defaultValue `'url'` */
  linkUrl?: string;
}

interface Magics {
  $el: HTMLElement;
  $refs: Record<string, HTMLElement | undefined>;
  $watch(name: string, callback: () => void): void;
  $nextTick(callback: () => void): void;
}

interface MarkdownState {
  view: MarkdownMode;
  source: string;
  toolbar(): HTMLElement | null;
  textarea(): HTMLTextAreaElement | null;
  splitParts(): { source: HTMLTextAreaElement; preview: HTMLElement } | null;
}

const TOOLBAR = '[data-scope="markdown"][data-part="toolbar"]';
const SOURCE = '[data-scope="markdown"][data-part="editor"] textarea';
const SPLIT = '[data-scope="markdown"][data-part="split"]';
const PREVIEW = '[data-scope="markdown"][data-part="preview"]';

/** The `apuiMarkdown` component: `view`, `source`, the rendered `html` and the toolbar. */
export function markdownComponent(options: MarkdownAlpineOptions = {}) {
  const sanitize = options.sanitize !== false;
  const keys: MarkdownKeydownOptions = {
    shortcuts: resolveMarkdownShortcuts(options.shortcuts),
    linkUrl: options.linkUrl,
  };
  let unlink: MarkdownScrollLink | undefined;
  // `$el` is the element a handler runs on; the parts are found from the root.
  let root: HTMLElement | undefined;
  let toolbarRef: HTMLElement | undefined;
  let unroving: (() => void) | undefined;

  return {
    view: (options.view ?? 'write') as MarkdownMode,
    source: options.source ?? '',

    /** The draft as HTML; empty while only the Write tab shows. */
    get html(): string {
      return this.view === 'write' ? '' : renderMarkdown(this.source, { sanitize });
    },

    init(this: Magics & MarkdownState) {
      root = this.$el;
      toolbarRef = this.$refs.toolbar;
      const toolbar = this.toolbar();
      // Kept through a morph, which drops the client's tabindex.
      if (toolbar) unroving = keepRovingTabIndex(toolbar, '[data-part="button"]');
      const link = () => {
        unlink?.();
        unlink = undefined;
        const parts = this.view === 'split' ? this.splitParts() : null;
        if (parts) unlink = linkMarkdownScroll(parts.source, parts.preview);
      };
      this.$nextTick(link);
      this.$watch('view', () => this.$nextTick(link));
      // The preview grows as the source does: keep it level with the caret's side.
      this.$watch('source', () => this.$nextTick(() => unlink?.sync()));
    },

    destroy() {
      unlink?.();
      unlink = undefined;
      unroving?.();
      unroving = undefined;
    },

    /** The toolbar: the `toolbar` ref, else the root's toolbar part. */
    toolbar(): HTMLElement | null {
      return toolbarRef ?? root?.querySelector<HTMLElement>(TOOLBAR) ?? null;
    },

    /** The source Textarea the toolbar edits: the enabled one on screen. */
    textarea(): HTMLTextAreaElement | null {
      const all = Array.from(root?.querySelectorAll<HTMLTextAreaElement>(SOURCE) ?? []).filter(
        (textarea) => !textarea.disabled,
      );
      return all.find((textarea) => textarea.getClientRects().length > 0) ?? all[0] ?? null;
    },

    /** Split mode's source and preview. */
    splitParts(): { source: HTMLTextAreaElement; preview: HTMLElement } | null {
      const split = root?.querySelector(SPLIT);
      const source = split?.querySelector<HTMLTextAreaElement>('textarea');
      const preview = split?.querySelector<HTMLElement>(PREVIEW);
      return source && preview ? { source, preview } : null;
    },

    /** Runs a toolbar command on the source. */
    run(this: MarkdownState, command: MarkdownCommand) {
      const textarea = this.textarea();
      if (textarea) runMarkdownCommand(textarea, command, keys);
    },

    /** The source Textarea's keydown: the shortcuts. */
    editorKeydown(this: MarkdownState, event: KeyboardEvent) {
      const textarea = event.currentTarget ?? event.target;
      if (!(textarea instanceof HTMLTextAreaElement)) return;
      markdownEditorKeydown(event, textarea, this.toolbar(), keys);
    },

    /** The toolbar's keydown: roving focus, Escape back to the source, and the shortcuts. */
    toolbarKeydown(this: MarkdownState, event: KeyboardEvent) {
      const toolbar = this.toolbar();
      if (toolbar) markdownToolbarKeydown(event, toolbar, this.textarea(), keys);
    },
  };
}
