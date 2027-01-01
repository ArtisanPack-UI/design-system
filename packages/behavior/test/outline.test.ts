// @vitest-environment happy-dom
/**
 * Outline (#155): ids from heading text, lists passed in, nesting by level,
 * the current section from heading positions, the link helpers, and the
 * React and Vue hooks. Scrolling, jumps and the Alpine component run in
 * Chromium (outline-alpine.test.ts).
 */
import { act, createElement, StrictMode, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';

import {
  OUTLINE_SLACK,
  outlineCurrent,
  outlineFromHeadings,
  outlineHandlesClick,
  outlineHeadings,
  outlineIsHeading,
  outlineJump,
  outlineIds,
  outlineItems,
  outlineLayout,
  outlineLevels,
  outlineLinkTarget,
  outlineListElement,
  outlineMarkCurrent,
  outlineSame,
  outlineScrollParent,
  outlineSlug,
  outlineTree,
} from '../src/widgets/outline';
import { useOutline as useReactOutline } from '../src/react';
import { useOutline as useVueOutline } from '../src/vue';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('ids, levels and lists', () => {
  it('makes ids from heading text in any script', () => {
    expect(outlineSlug('Getting started')).toBe('getting-started');
    expect(outlineSlug('  Café au lait!  ')).toBe('cafe-au-lait');
    expect(outlineSlug('Über uns')).toBe('uber-uns');
    expect(outlineSlug('日本語 ガイド')).toBe('日本語-ガイド');
    expect(outlineSlug('Step 2: install')).toBe('step-2-install');
    expect(outlineSlug('—')).toBe('section');
    expect(outlineSlug('हिन्दी')).toBe('हिन्दी');
    expect(outlineSlug('Ἀθῆναι')).toBe('αθηναι');
  });

  it('clamps the levels and never lets max be shallower than min', () => {
    expect(outlineLevels()).toEqual([2, 3]);
    expect(outlineLevels({ minLevel: 1, maxLevel: 4 })).toEqual([1, 4]);
    expect(outlineLevels({ minLevel: 0, maxLevel: 9 })).toEqual([1, 6]);
    expect(outlineLevels({ minLevel: 4, maxLevel: 2 })).toEqual([4, 4]);
    expect(outlineLevels({ minLevel: '3' as never, maxLevel: Number.NaN })).toEqual([3, 3]);
  });

  it('falls back to the panel layout', () => {
    expect(outlineLayout('collapsible')).toBe('collapsible');
    expect(outlineLayout('drawer')).toBe('panel');
    expect(outlineLayout(undefined)).toBe('panel');
  });

  it('cleans a list passed in', () => {
    expect(
      outlineItems([
        { id: '#intro', label: '  Intro ', level: 2 },
        { id: 'title', label: 'Title', level: 1 },
        { id: 'deep', label: 'Deep', level: 5 },
        { id: 'setup', label: 'Setup' },
        { id: 'intro', label: 'Again', level: 2 },
        { id: '', label: 'No id', level: 2 },
        { id: 'empty', label: '   ', level: 2 },
        null,
        'nope',
        { id: 'install', label: 'Install', level: 3 },
      ]),
    ).toEqual([
      { id: 'intro', label: 'Intro', level: 2 },
      { id: 'setup', label: 'Setup', level: 2 },
      { id: 'install', label: 'Install', level: 3 },
    ]);
    expect(outlineItems('nope')).toEqual([]);
  });

  it('nests by level, and a skipped level under the nearest shallower entry', () => {
    const tree = outlineTree([
      { id: 'a', label: 'A', level: 2 },
      { id: 'a1', label: 'A1', level: 3 },
      { id: 'a1x', label: 'A1x', level: 4 },
      { id: 'b', label: 'B', level: 2 },
      { id: 'b1', label: 'B1', level: 4 },
      { id: 'b2', label: 'B2', level: 3 },
      { id: 'c', label: 'C', level: 3 },
    ]);
    const shape = (nodes: typeof tree): unknown =>
      nodes.map((node) => (node.children.length ? [node.id, shape(node.children)] : node.id));
    expect(shape(tree)).toEqual([
      ['a', [['a1', ['a1x']]]],
      ['b', ['b1', 'b2', 'c']],
    ]);
    expect(outlineIds(tree)).toEqual(['a', 'a1', 'a1x', 'b', 'b1', 'b2', 'c']);
  });

  it('compares lists entry by entry', () => {
    const a = [{ id: 'x', label: 'X', level: 2 }];
    expect(outlineSame(a, [{ id: 'x', label: 'X', level: 2 }])).toBe(true);
    expect(outlineSame(a, [{ id: 'x', label: 'Y', level: 2 }])).toBe(false);
    expect(outlineSame(a, [])).toBe(false);
  });
});

describe('headings', () => {
  it('lists the levels asked for, skipping hidden, ignored and outline headings', () => {
    document.body.innerHTML = `
      <article id="doc">
        <h1>Title</h1>
        <h2>Intro</h2>
        <h3 data-outline-label="Short name">A very long heading</h3>
        <h4>Too deep</h4>
        <h2 data-outline-ignore>Ignored</h2>
        <div hidden><h2>Hidden</h2></div>
        <nav class="apui-outline"><h2>On this page</h2></nav>
        <h2>   </h2>
        <h2>Intro</h2>
        <h3 id="kept">Kept id</h3>
      </article>
      <p id="intro-2">Already taken</p>`;
    const doc = document.getElementById('doc')!;
    expect(outlineHeadings(doc).map((h) => h.textContent)).toEqual([
      'Intro',
      'A very long heading',
      'Intro',
      'Kept id',
    ]);
    expect(outlineFromHeadings(doc)).toEqual([
      { id: 'intro', label: 'Intro', level: 2 },
      { id: 'short-name', label: 'Short name', level: 3 },
      { id: 'intro-3', label: 'Intro', level: 2 },
      { id: 'kept', label: 'Kept id', level: 3 },
    ]);
    // Ids stick, so a second pass (after the content changed) agrees.
    expect(outlineFromHeadings(doc).map((item) => item.id)).toEqual([
      'intro',
      'short-name',
      'intro-3',
      'kept',
    ]);
    expect(outlineFromHeadings(doc, { minLevel: 1, maxLevel: 4 }).map((i) => i.label)).toEqual([
      'Title',
      'Intro',
      'Short name',
      'Too deep',
      'Intro',
      'Kept id',
    ]);
  });

  it('prefixes the ids it gives, and stays linear with many headings of the same text', () => {
    document.body.innerHTML = `<article id="doc"><h2>Config</h2><h2 id="own">Own</h2></article>`;
    expect(
      outlineFromHeadings(document.getElementById('doc')!, { idPrefix: 'user-content-' }).map(
        (item) => item.id,
      ),
    ).toEqual(['user-content-config', 'own']);

    document.body.innerHTML = `<article id="doc">${'<h2>a</h2>'.repeat(3000)}</article><p id="a-5"></p>`;
    const lookups = vi.spyOn(document, 'getElementById');
    const ids = outlineFromHeadings(document.getElementById('doc')!).map((item) => item.id);
    expect(ids.slice(0, 6)).toEqual(['a', 'a-2', 'a-3', 'a-4', 'a-6', 'a-7']);
    expect(new Set(ids).size).toBe(3000);
    expect(lookups.mock.calls.length).toBeLessThan(3100);
    lookups.mockRestore();
  });

  it("puts the author's inline scroll margin back when the offset goes", () => {
    document.body.innerHTML = `<h2 id="setup" style="scroll-margin-block-start: 128px !important">Setup</h2>`;
    const heading = document.getElementById('setup')!;
    outlineJump('setup', { offset: 64 });
    expect(heading.style.getPropertyValue('scroll-margin-block-start')).toBe('64px');
    outlineJump('setup', { offset: 32 });
    outlineJump('setup', { offset: 0 });
    expect(heading.style.getPropertyValue('scroll-margin-block-start')).toBe('128px');
    expect(heading.style.getPropertyPriority('scroll-margin-block-start')).toBe('important');

    document.body.innerHTML = `<h2 id="plain">Plain</h2>`;
    const plain = document.getElementById('plain')!;
    outlineJump('plain', { offset: 64 });
    outlineJump('plain', { offset: 0 });
    expect(plain.style.getPropertyValue('scroll-margin-block-start')).toBe('');
  });

  it('jumps only to headings', () => {
    document.body.innerHTML = `<h2 id="setup">Setup</h2><form id="login"></form><div id="aria" role="heading" aria-level="2">A</div>`;
    expect(outlineIsHeading(document.getElementById('setup')!)).toBe(true);
    expect(outlineIsHeading(document.getElementById('aria')!)).toBe(true);
    expect(outlineJump('login')).toBe(false);
    expect(document.getElementById('login')!.hasAttribute('tabindex')).toBe(false);
    expect(outlineJump('setup')).toBe(true);
    expect(document.activeElement?.id).toBe('setup');
  });

  it('finds the element that scrolls the headings, not one that only clips', () => {
    document.body.innerHTML = `
      <div id="pane" style="overflow-y: auto"><section><h2 id="in-pane">In a pane</h2></section></div>
      <main id="clip" style="overflow-x: hidden; overflow-y: auto"><h2 id="clipped">Clipped</h2></main>
      <h2 id="on-page">On the page</h2>`;
    // happy-dom has no layout: give the pane more content than it shows.
    const pane = document.getElementById('pane')!;
    Object.defineProperty(pane, 'scrollHeight', { value: 900 });
    Object.defineProperty(pane, 'clientHeight', { value: 300 });
    expect(outlineScrollParent(document.getElementById('in-pane')!)).toBe(pane);
    expect(outlineScrollParent(document.getElementById('clipped')!)).toBe(window);
    expect(outlineScrollParent(document.getElementById('on-page')!)).toBe(window);
  });

  it('lists a repeated id once', () => {
    document.body.innerHTML = `<article id="doc"><h2 id="faq">FAQ</h2><h2 id="faq">FAQ again</h2><h2>Next</h2></article>`;
    expect(outlineFromHeadings(document.getElementById('doc')!)).toEqual([
      { id: 'faq', label: 'FAQ', level: 2 },
      { id: 'next', label: 'Next', level: 2 },
    ]);
  });
});

describe('the current section', () => {
  const view = { line: 0 };

  it('is the last heading at or above the reading line', () => {
    expect(outlineCurrent([], view)).toBe(-1);
    expect(outlineCurrent([40, 400, 900], view)).toBe(-1);
    expect(outlineCurrent([OUTLINE_SLACK, 400, 900], view)).toBe(0);
    expect(outlineCurrent([-500, -20, 300], view)).toBe(1);
    expect(outlineCurrent([-500, 60, 300], { line: 64 })).toBe(1);
  });

  it('is the last heading in view once the end is reached', () => {
    expect(outlineCurrent([-900, -300, 200, 500], { line: 0, end: 600 })).toBe(3);
    expect(outlineCurrent([-900, -300, 200, 700], { line: 0, end: 600 })).toBe(2);
    expect(outlineCurrent([-900, -300], { line: 0, end: 600 })).toBe(1);
  });
});

describe('links', () => {
  it('reads the id a link points at', () => {
    const link = (href: string | null) => {
      const a = document.createElement('a');
      if (href !== null) a.setAttribute('href', href);
      return a;
    };
    expect(outlineLinkTarget(link('#setup'))).toBe('setup');
    expect(outlineLinkTarget(link('#%E6%97%A5%E6%9C%AC'))).toBe('日本');
    expect(outlineLinkTarget(link('#%E0%A4%A'))).toBe('%E0%A4%A');
    expect(outlineLinkTarget(link('/docs#setup'))).toBeNull();
    expect(outlineLinkTarget(link('#'))).toBeNull();
    expect(outlineLinkTarget(link(null))).toBeNull();
    expect(outlineLinkTarget(null)).toBeNull();
  });

  it('jumps only on a plain primary click', () => {
    const click = (init: MouseEventInit) => new MouseEvent('click', { cancelable: true, ...init });
    expect(outlineHandlesClick(click({ button: 0 }))).toBe(true);
    expect(outlineHandlesClick(click({ button: 1 }))).toBe(false);
    for (const key of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) {
      expect(outlineHandlesClick(click({ [key]: true }))).toBe(false);
    }
    const handled = click({});
    handled.preventDefault();
    expect(outlineHandlesClick(handled)).toBe(false);
  });

  it('builds the nested list as text, and moves the mark', () => {
    const tree = outlineTree([
      { id: 'a', label: '<img src=x onerror=alert(1)>', level: 2 },
      { id: 'a b', label: 'Child', level: 3 },
      { id: 'c', label: 'C', level: 2 },
    ]);
    const list = outlineListElement(tree, document, 'c');
    document.body.append(list);
    expect(list.querySelector('img')).toBeNull();
    expect(list.outerHTML).toBe(
      '<ul data-scope="outline" data-part="list">' +
        '<li data-scope="outline" data-part="item" data-level="2"><a data-scope="outline" data-part="link" href="#a">&lt;img src=x onerror=alert(1)&gt;</a>' +
        '<ul data-scope="outline" data-part="list"><li data-scope="outline" data-part="item" data-level="3"><a data-scope="outline" data-part="link" href="#a%20b">Child</a></li></ul></li>' +
        '<li data-scope="outline" data-part="item" data-level="2"><a data-scope="outline" data-part="link" href="#c" aria-current="location">C</a></li>' +
        '</ul>',
    );
    outlineMarkCurrent(list, 'a b');
    expect(
      Array.from(list.querySelectorAll('[aria-current]')).map((a) => a.getAttribute('href')),
    ).toEqual(['#a%20b']);
    outlineMarkCurrent(list, null);
    expect(list.querySelector('[aria-current]')).toBeNull();
  });
});

describe('useOutline', () => {
  const ITEMS = [
    { id: 'intro', label: 'Intro', level: 2 },
    { id: 'setup', label: 'Setup', level: 3 },
  ];
  const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

  it('React: renders items on the server, and reads a target after mount', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const Server = () => {
      const outline = useReactOutline({ items: ITEMS });
      return createElement('p', null, outlineIds(outline.tree).join(','));
    };
    expect(renderToString(createElement(Server))).toBe('<p>intro,setup</p>');

    document.body.innerHTML = '<article id="doc"><h2>One</h2><h3>Two</h3></article>';
    const seen: ReturnType<typeof useReactOutline>[] = [];
    const Probe = () => {
      seen.push(useReactOutline({ target: '#doc' }));
      return null;
    };
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    await act(() => root.render(createElement(StrictMode, null, createElement(Probe))));
    expect(outlineIds(seen.at(-1)!.tree)).toEqual(['one', 'two']);

    document.getElementById('doc')!.insertAdjacentHTML('beforeend', '<h2>Three</h2>');
    await act(frame);
    await act(frame);
    expect(outlineIds(seen.at(-1)!.tree)).toEqual(['one', 'two', 'three']);
    expect(seen.at(-1)!.jump('missing')).toBe(false);
    await act(() => root.unmount());
  });

  it('React: follows the element a ref points at when React swaps it', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const seen: string[][] = [];
    const Page = ({ which }: { which: 'none' | 'a' | 'b' }) => {
      const article = useRef<HTMLElement>(null);
      seen.push(outlineIds(useReactOutline({ target: article }).tree));
      if (which === 'none') return null;
      return createElement(
        'article',
        { key: which, ref: article },
        createElement('h2', null, which === 'a' ? 'First' : 'Second'),
      );
    };
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    await act(() => root.render(createElement(Page, { which: 'none' })));
    expect(seen.at(-1)).toEqual([]);
    await act(() => root.render(createElement(Page, { which: 'a' })));
    expect(seen.at(-1)).toEqual(['first']);
    await act(() => root.render(createElement(Page, { which: 'b' })));
    expect(seen.at(-1)).toEqual(['second']);
    await act(() => root.unmount());
  });

  it('Vue: renders items on the server, and follows a target and items after mount', async () => {
    const ServerHost = defineComponent({
      setup() {
        const outline = useVueOutline({ items: ITEMS });
        return () => h('p', outlineIds(outline.tree.value).join(','));
      },
    });
    expect(await renderVue(createSSRApp(ServerHost))).toBe('<p>intro,setup</p>');

    document.body.innerHTML = '<article id="doc"><h2>One</h2><h4>Skipped</h4></article>';
    const options = ref<{ target?: string; items?: typeof ITEMS; maxLevel?: number }>({
      target: '#doc',
    });
    let api: ReturnType<typeof useVueOutline> | undefined;
    const Host = defineComponent({
      setup() {
        api = useVueOutline(() => options.value);
        return () => h('span');
      },
    });
    const el = document.createElement('div');
    const app = createApp(Host);
    app.mount(el);
    expect(outlineIds(api!.tree.value)).toEqual(['one']);
    options.value = { target: '#doc', maxLevel: 4 };
    await nextTick();
    expect(outlineIds(api!.tree.value)).toEqual(['one', 'skipped']);
    document.getElementById('doc')!.insertAdjacentHTML('beforeend', '<h2>Two</h2>');
    await frame();
    await frame();
    expect(outlineIds(api!.tree.value)).toEqual(['one', 'skipped', 'two']);
    options.value = { items: ITEMS };
    await nextTick();
    expect(outlineIds(api!.tree.value)).toEqual(['intro', 'setup']);
    expect(api!.isCurrent('intro')).toBe(false);
    app.unmount();
  });
  it('React: a collapsible outline opens, toggles and closes after a jump that lands', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = '<article id="doc"><h2 id="intro">Intro</h2></article>';
    const changes: boolean[] = [];
    let api: ReturnType<typeof useReactOutline> | undefined;
    let panel: ReturnType<typeof useReactOutline> | undefined;
    const Probe = () => {
      api = useReactOutline({
        items: ITEMS,
        layout: 'collapsible',
        defaultOpen: true,
        onOpenChange: (open) => changes.push(open),
      });
      panel = useReactOutline({ items: ITEMS });
      return null;
    };
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    await act(() => root.render(createElement(Probe)));
    expect(api!.layout).toBe('collapsible');
    expect(api!.open).toBe(true);
    expect(panel!.open).toBe(true);
    // A failed jump leaves it open.
    await act(async () => void api!.jump('missing'));
    expect(api!.open).toBe(true);
    let jumped = false;
    await act(async () => void (jumped = api!.jump('intro')));
    expect(jumped).toBe(true);
    expect(api!.open).toBe(false);
    await act(async () => api!.toggle());
    expect(api!.open).toBe(true);
    expect(changes).toEqual([false, true]);
    // A panel never closes.
    await act(async () => panel!.toggle());
    expect(panel!.open).toBe(true);
    await act(() => root.unmount());
  });

  it('React: a controlled outline asks again when the parent turns a request down', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = '<article id="doc"><h2 id="intro">Intro</h2></article>';
    const changes: boolean[] = [];
    let closed: ReturnType<typeof useReactOutline> | undefined;
    const Closed = () => {
      closed = useReactOutline({
        items: ITEMS,
        layout: 'collapsible',
        open: false,
        onOpenChange: (open) => changes.push(open),
      });
      return null;
    };
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    await act(() => root.render(createElement(Closed)));
    await act(async () => closed!.toggle());
    await act(async () => closed!.toggle());
    expect(closed!.open).toBe(false);
    expect(changes).toEqual([true, true]);

    const closes: boolean[] = [];
    let opened: ReturnType<typeof useReactOutline> | undefined;
    const Opened = () => {
      opened = useReactOutline({
        items: ITEMS,
        layout: 'collapsible',
        open: true,
        onOpenChange: (open) => closes.push(open),
      });
      return null;
    };
    await act(() => root.render(createElement(Opened)));
    await act(async () => void opened!.jump('intro'));
    await act(async () => void opened!.jump('intro'));
    expect(opened!.open).toBe(true);
    expect(closes).toEqual([false, false]);
    await act(() => root.unmount());
  });

  it('Vue: a collapsible outline opens, toggles and closes after a jump that lands', async () => {
    document.body.innerHTML = '<article id="doc"><h2 id="intro">Intro</h2></article>';
    const changes: boolean[] = [];
    const open = ref(true);
    let api: ReturnType<typeof useVueOutline> | undefined;
    const Host = defineComponent({
      setup() {
        api = useVueOutline(() => ({
          items: ITEMS,
          layout: 'collapsible',
          open: open.value,
          onOpenChange: (next: boolean) => {
            changes.push(next);
            open.value = next;
          },
        }));
        return () => h('span');
      },
    });
    const app = createApp(Host);
    app.mount(document.createElement('div'));
    expect(api!.open.value).toBe(true);
    expect(api!.jump('missing')).toBe(false);
    expect(api!.open.value).toBe(true);
    expect(api!.jump('intro')).toBe(true);
    expect(api!.open.value).toBe(false);
    api!.toggle();
    expect(api!.open.value).toBe(true);
    expect(changes).toEqual([false, true]);
    app.unmount();
  });

  it('Vue: follows a selector target that a v-if replaces', async () => {
    const which = ref<'none' | 'a' | 'b'>('none');
    let api: ReturnType<typeof useVueOutline> | undefined;
    const Host = defineComponent({
      setup() {
        api = useVueOutline({ target: '#doc' });
        return () =>
          which.value === 'none'
            ? h('p')
            : h('article', { id: 'doc', key: which.value }, [
                h('h2', which.value === 'a' ? 'First' : 'Second'),
              ]);
      },
    });
    const el = document.createElement('div');
    document.body.append(el);
    const app = createApp(Host);
    app.mount(el);
    expect(outlineIds(api!.tree.value)).toEqual([]);
    which.value = 'a';
    await nextTick();
    await nextTick();
    expect(outlineIds(api!.tree.value)).toEqual(['first']);
    which.value = 'b';
    await nextTick();
    await nextTick();
    expect(outlineIds(api!.tree.value)).toEqual(['second']);
    app.unmount();
  });
});
