import { loadManifest } from '@artisanpack-ui/manifest';
import { defineComponent, h } from 'vue';

import expectations from './reference/parity-expectations.json';
import { checkParity, normalizeMarkup, ParityError, sampleValue } from '../src/parity';
import { checkReactParity, expectReactParity } from '../src/react';
import { checkVueParity, declaredVueApi, expectVueParity } from '../src/vue';
import { manifestsDir, probe, reference } from './helpers';
import { Price } from './reference/satellite/react/Price';
import { BrokenProbe as ReactBroken, Probe as ReactProbe } from './reference/react/Probe';
import { BrokenProbe as VueBroken, Probe as VueProbe } from './reference/vue/Probe';

const declared = (stack: string) =>
  expectations.declared.map((line) => line.replace('{stack}', stack));

describe('React', () => {
  it('passes the reference Probe', async () => {
    expect(await checkReactParity(ReactProbe, probe())).toEqual([]);
    await expectReactParity(ReactProbe, 'Probe', { manifests: manifestsDir });
  });

  it('reports every drift in BrokenProbe', async () => {
    expect(await checkReactParity(ReactBroken, probe())).toEqual(expectations.rendered);
  });

  it("looks for a prop's effect against a render with its own fixture", async () => {
    const manifest = probe();
    const withContext = (fixture: Record<string, unknown>) => ({
      ...manifest,
      props: manifest.props.map((prop) =>
        prop.name === 'leadingIcon' ? { ...prop, fixture } : prop,
      ),
    });
    expect(await checkReactParity(ReactProbe, withContext({ loading: true }))).toEqual([]);
    // With the icon already set by its context, setting it again changes nothing.
    expect(await checkReactParity(ReactProbe, withContext({ leadingIcon: 'star' }))).toEqual([
      'prop leadingIcon: has no effect on the markup',
    ]);
  });

  it("renders a part with its own fixture when the parts props don't render it", async () => {
    const manifest = probe();
    manifest.fixture = { ...manifest.fixture, parts: { leadingIcon: 'star' } };
    expect(await checkReactParity(ReactProbe, manifest)).toEqual([
      'part spinner: missing [data-scope="probe"][data-part="spinner"]',
    ]);
    manifest.parts = manifest.parts.map((part) =>
      part.name === 'spinner' ? { ...part, fixture: { loading: true } } : part,
    );
    expect(await checkReactParity(ReactProbe, manifest)).toEqual([]);
  });

  it("judges each part by its own fixture, whatever another part's fixture renders", async () => {
    const manifest = probe();
    manifest.fixture = { ...manifest.fixture, parts: {} };
    manifest.parts = manifest.parts.map((part) =>
      part.name === 'icon'
        ? { ...part, fixture: { leadingIcon: 'star', loading: true } }
        : part.name === 'spinner'
          ? { ...part, fixture: { loading: true } }
          : part,
    );
    // Broken: the spinner needs the icon too.
    const render = async (props: Record<string, unknown>) =>
      `<button class="apui-probe"><span data-scope="probe" data-part="label">Probe</span>${
        props.leadingIcon ? '<span data-scope="probe" data-part="icon"></span>' : ''
      }${props.leadingIcon && props.loading ? '<span data-scope="probe" data-part="spinner"></span>' : ''}</button>`;
    const parts = (await checkParity(manifest, 'react', render)).filter((p) =>
      p.startsWith('part '),
    );
    expect(parts).toEqual(['part spinner: missing [data-scope="probe"][data-part="spinner"]']);
  });

  it('rejects a part fixture render that loses the root', async () => {
    const manifest = probe();
    manifest.fixture = { ...manifest.fixture, parts: { leadingIcon: 'star' } };
    manifest.parts = manifest.parts.map((part) =>
      part.name === 'spinner' ? { ...part, fixture: { loading: true } } : part,
    );
    const render = async (props: Record<string, unknown>) =>
      props.loading
        ? '<span data-scope="probe" data-part="spinner"></span>'
        : `<button class="apui-probe"><span data-scope="probe" data-part="label">Probe</span>${
            props.leadingIcon ? '<span data-scope="probe" data-part="icon"></span>' : ''
          }</button>`;
    const parts = (await checkParity(manifest, 'react', render)).filter((p) =>
      p.startsWith('part '),
    );
    expect(parts).toEqual(['part spinner: missing [data-scope="probe"][data-part="spinner"]']);
  });

  it('checks declared props and events when given them', async () => {
    const problems = await checkReactParity(ReactBroken, probe(), {
      declared: {
        props: ['variant', 'color', 'size', 'disabled', 'tone'],
        events: ['onClick'],
      },
    });
    expect(problems).toEqual([
      ...expectations.rendered,
      'prop loading: not declared by the react component',
      'prop leadingIcon: not declared by the react component',
      'prop tone: declared but not in the manifest',
      'event onPress: not emitted by the react component',
      'event onClick: emitted but not in the manifest',
    ]);
  });

  it('throws a ParityError listing the problems', async () => {
    const error = await expectReactParity(ReactBroken, probe()).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ParityError);
    expect((error as ParityError).message).toContain('Probe (react) drifts from its manifest:');
    expect((error as ParityError).problems).toEqual(expectations.rendered);
  });

  it('skips a stack the component does not ship in (D-003)', async () => {
    const m = probe();
    m.stacks.react = false;
    expect(await checkReactParity(ReactBroken, m)).toEqual([]);
  });
});

describe('Vue', () => {
  it('passes the reference Probe, including its props and emits', async () => {
    expect(declaredVueApi(VueProbe)).toEqual({
      props: ['variant', 'color', 'size', 'disabled', 'loading', 'leadingIcon'],
      events: ['press'],
    });
    expect(await checkVueParity(VueProbe, probe())).toEqual([]);
    await expectVueParity(VueProbe, 'Probe', { manifests: manifestsDir });
  });

  it('reports every drift in BrokenProbe, the same as the other stacks', async () => {
    expect(await checkVueParity(VueBroken, probe())).toEqual([
      ...expectations.rendered,
      ...declared('vue'),
    ]);
  });

  it('ignores declared names that are internal', async () => {
    const problems = await checkVueParity(VueBroken, probe(), {
      ignoreDeclared: ['tone', 'click'],
    });
    expect(problems).not.toContain('prop tone: declared but not in the manifest');
    expect(problems).not.toContain('event click: emitted but not in the manifest');
  });
});

describe('checkParity', () => {
  const button = (html: string) => () => html;

  it('reports a missing root first and stops', async () => {
    expect(await checkParity(probe(), 'react', button('<div></div>'))).toEqual([
      'root: no element with class "apui-probe"',
    ]);
  });

  it('reports the wrong root element and a missing default', async () => {
    const problems = await checkParity(
      probe(),
      'react',
      (props) =>
        `<div class="apui-probe" data-variant="${props.variant ?? ''}" data-size="${props.size ?? 'md'}" data-color="${props.color ?? 'primary'}"></div>`,
    );
    expect(problems.slice(0, 2)).toEqual([
      'root: renders <div>, expected button',
      'prop variant: the default renders data-variant="", expected data-variant="solid"',
    ]);
  });

  it('exempts props from the effect check', async () => {
    const problems = await checkReactParity(ReactBroken, probe(), {
      ignoreEffects: ['leadingIcon'],
    });
    expect(problems).not.toContain('prop leadingIcon: has no effect on the markup');
  });

  it('samples from the fixture parts, then by type', () => {
    const m = probe();
    expect(sampleValue(m.props[5]!, m)).toBe('star');
    expect(sampleValue(m.props[0]!, m)).toBe('outline');
    expect(sampleValue(m.props[3]!, m)).toBe(true);
    expect(sampleValue({ name: 'classes', type: 'object', description: '' }, m)).toEqual({
      root: 'apui-parity-sample',
    });
  });

  it('leaves a callback prop out of the effect check', async () => {
    const m = probe();
    const rowLabel = { name: 'rowLabel', type: 'function' as const, description: 'x' };
    expect(sampleValue(rowLabel, m)).toBeUndefined();
    m.props.push(rowLabel);
    const problems = await checkReactParity(ReactBroken, m);
    expect(problems).not.toContain('prop rowLabel: has no effect on the markup');
  });
});

describe('review fixes', () => {
  const probeMarkup = (props: Record<string, unknown>) =>
    `<button class="apui-probe" data-variant="${props.variant ?? 'solid'}" data-color="${props.color ?? 'primary'}" data-size="${props.size ?? 'md'}"${props.disabled ? ' disabled' : ''}${props.loading ? ' aria-busy="true"' : ''}>` +
    `${props.leadingIcon ? '<span data-scope="probe" data-part="icon"></span>' : ''}<span data-scope="probe" data-part="label">Probe</span>${props.loading ? '<span data-scope="probe" data-part="spinner"></span>' : ''}</button>`;

  it('reports a root that disappears with the parts props', async () => {
    const problems = await checkParity(probe(), 'react', (props) =>
      props.loading && props.leadingIcon ? '<p>crashed</p>' : probeMarkup(props),
    );
    expect(problems).toContain(
      'root: no element with class "apui-probe" with the fixture\'s parts props',
    );
  });

  it("matches Zag's kebab-case part names to the manifest's camelCase ones (D-019)", async () => {
    const manifest = probe();
    manifest.parts = manifest.parts.map((part) =>
      part.name === 'label' ? { ...part, name: 'itemText' } : part,
    );
    const as = (name: string) => (props: Record<string, unknown>) =>
      probeMarkup(props).replace('data-part="label"', `data-part="${name}"`);
    expect(await checkParity(manifest, 'react', as('item-text'))).toEqual([]);
    expect(await checkParity(manifest, 'react', as('itemText'))).toEqual([]);
    expect(await checkParity(manifest, 'react', as('item-label'))).toEqual([
      'part itemText: missing [data-scope="probe"][data-part="itemText"]',
      'part item-label: rendered but not in the manifest',
    ]);
  });

  it("finds parts outside the root, such as an overlay's trigger (D-019)", async () => {
    const problems = await checkParity(probe(), 'react', (props) => {
      const markup = probeMarkup(props);
      const icon = '<span data-scope="probe" data-part="icon"></span>';
      // The icon moves out of the root, as a dialog's trigger sits outside its panel.
      return markup.includes(icon) ? `${icon}${markup.replace(icon, '')}` : markup;
    });
    expect(problems).toEqual([]);
  });

  it('ignores a root with data-scope but no data-part', async () => {
    const problems = await checkParity(probe(), 'react', (props) =>
      probeMarkup(props).replace('class="apui-probe"', 'class="apui-probe" data-scope="probe"'),
    );
    expect(problems).toEqual([]);
  });

  it('counts a same-named attribute on an inner element as an effect, but not root fallthrough', async () => {
    const withInner = await checkParity(probe(), 'react', (props) =>
      probeMarkup(props)
        .replace(
          '<span data-scope="probe" data-part="label">',
          `<span data-scope="probe" data-part="label"${props.leadingIcon ? ` leadingicon="${props.leadingIcon}"` : ''}>`,
        )
        .replace(/<span data-scope="probe" data-part="icon"><\/span>/, ''),
    );
    expect(withInner).not.toContain('prop leadingIcon: has no effect on the markup');

    const fallthrough = await checkParity(probe(), 'react', (props) =>
      probeMarkup({ ...props, leadingIcon: undefined }).replace(
        'class="apui-probe"',
        `class="apui-probe"${props.leadingIcon ? ` leadingicon="${props.leadingIcon}"` : ''}`,
      ),
    );
    expect(fallthrough).toContain('prop leadingIcon: has no effect on the markup');
  });
});

describe('normalizeMarkup', () => {
  it('ignores attribute order, whitespace and generated ids', () => {
    expect(normalizeMarkup('<b  id="«r1»" class="x" aria-controls="«r2»">a\n  b</b>')).toBe(
      normalizeMarkup('<b class="x" aria-controls="v-3" id="v-9">a b</b>'),
    );
    expect(normalizeMarkup('<b class="x"></b>')).not.toBe(normalizeMarkup('<b class="y"></b>'));
  });
});

describe('a satellite component (#144)', () => {
  const manifests = `${reference}/satellite/manifests`;

  it('checks an external manifest by name with the external option', async () => {
    expect(await checkReactParity(Price, 'Price', { manifests, external: true })).toEqual([]);
    expect(() => checkReactParity(Price, 'Price', { manifests })).toThrow('/rootClass');
  });

  it("keeps a Vue component's own value prop instead of binding modelValue", async () => {
    const price = loadManifest('Price', manifests, { external: true });
    const manifest = {
      ...price,
      stacks: { ...price.stacks, vue: { name: 'Price' } },
      props: price.props.map((prop) =>
        prop.name === 'amount' ? { ...prop, name: 'value' } : prop,
      ),
      fixture: { ...price.fixture, props: { value: '$24.00' } },
    };
    const VuePrice = defineComponent({
      props: { value: { type: String, required: true }, withTax: Boolean },
      setup: (props) => () =>
        h('span', { class: 'ec-price', 'data-scope': 'price', 'data-part': 'root' }, [
          h('span', { 'data-scope': 'price', 'data-part': 'amount' }, props.value),
          props.withTax
            ? h('span', { 'data-scope': 'price', 'data-part': 'tax' }, 'incl. tax')
            : null,
        ]),
    });
    expect(await checkVueParity(VuePrice, manifest)).toEqual([]);
    await expect(expectVueParity(VuePrice, manifest)).resolves.toBeUndefined();
  });

  it('binds value under the name options.declared gives when the component has no props option', async () => {
    const price = loadManifest('Price', manifests, { external: true });
    const manifest = {
      ...price,
      stacks: { ...price.stacks, vue: { name: 'Price' } },
      props: price.props.map((prop) =>
        prop.name === 'amount' ? { ...prop, name: 'value', required: false } : prop,
      ),
      // Left out of the base fixture, so the effect check renders a sample value.
      fixture: { ...price.fixture, props: {} },
    };
    // A functional component: its props aren't readable from an options object,
    // so the caller declares them, and everything bound arrives as attrs. It
    // doesn't pass attrs through, so a `value` bound as `modelValue` is lost.
    const VuePrice = (_props: unknown, { attrs }: { attrs: Record<string, unknown> }) =>
      h('span', { class: 'ec-price', 'data-scope': 'price', 'data-part': 'root' }, [
        h('span', { 'data-scope': 'price', 'data-part': 'amount' }, String(attrs.value ?? '')),
        attrs.withTax
          ? h('span', { 'data-scope': 'price', 'data-part': 'tax' }, 'incl. tax')
          : null,
      ]);
    VuePrice.inheritAttrs = false;
    const problems = await checkVueParity(VuePrice, manifest, {
      declared: { props: ['value', 'withTax'], events: [] },
    });
    expect(problems.filter((problem) => problem.startsWith('prop value'))).toEqual([]);
    expect(problems).toEqual([]);
  });
});
