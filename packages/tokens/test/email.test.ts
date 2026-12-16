/**
 * The email palette (#185, G79): fixed hex colours for light and dark
 * clients, every text role readable on the card and the page, and the
 * button's text on the button.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { contrast, toRgba } from '../scripts/lib/contrast.mjs';
import { EMAIL_ROLES, emailPalettes as build } from '../scripts/lib/email.mjs';
import { loadTokens, TokenError } from '../scripts/lib/model.mjs';
import { emailFontFamily, emailPalette, emailPalettes } from '../src/email';

const root = join(__dirname, '..');
const model = loadTokens(join(root, 'tokens'));

const ratio = (fg: string, bg: string) => contrast(toRgba({ hex: fg }), toRgba({ hex: bg }));

const TEXT = ['text', 'muted', 'link', 'positive', 'negative'] as const;

describe.each(['light', 'dark'] as const)('the %s palette', (theme) => {
  const palette = emailPalettes[theme];

  it('is every role, as a six-digit hex colour', () => {
    expect(Object.keys(palette)).toEqual(Object.keys(EMAIL_ROLES));
    for (const value of Object.values(palette)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
  });

  it.each(TEXT)('%s reaches 4.5:1 on the card and the page', (role) => {
    expect(ratio(palette[role], palette.card)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(palette[role], palette.page)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['buttonText', 'button'],
    ['badgeText', 'badge'],
    ['infoText', 'info'],
    ['warningText', 'warning'],
  ] as const)('%s reaches 4.5:1 on %s', (fg, bg) => {
    expect(ratio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('matches the tokens it comes from', () => {
    expect(palette).toEqual(build(model)[theme]);
  });
});

describe('emailPalette', () => {
  it('is light unless dark is asked for', () => {
    expect(emailPalette()).toEqual(emailPalettes.light);
    expect(emailPalette('dark')).toEqual(emailPalettes.dark);
  });

  it('lays hex overrides over the palette and ignores anything else', () => {
    const palette = emailPalette('light', {
      button: '#0B7A75',
      link: 'red; background: url(x)',
      // @ts-expect-error an unknown role is ignored
      nope: '#000000',
    });
    expect(palette.button).toBe('#0b7a75');
    expect(palette.link).toBe(emailPalettes.light.link);
    expect(palette).not.toHaveProperty('nope');
  });
});

describe('the font stack', () => {
  it('falls back to system faces and needs no web font', () => {
    expect(emailFontFamily).toMatch(/-apple-system/);
    expect(emailFontFamily).toMatch(/Arial, sans-serif$/);
  });
});

describe('the PHP output', () => {
  it('carries both palettes', () => {
    const php = readFileSync(join(root, 'generated/email.php'), 'utf8');
    expect(php).toContain(`'page'`);
    expect(php).toContain(emailPalettes.dark.card);
  });
});

describe('emailPalette overrides', () => {
  it('takes only the hex forms bgcolor and VML read: 3 or 6 digits, as 6', () => {
    expect(emailPalette('light', { button: '#abc' }).button).toBe('#aabbcc');
    expect(emailPalette('light', { button: '#AABBCC' }).button).toBe('#aabbcc');
    for (const value of ['#abcd', '#aabbccdd', '#12345', '#1234567', '#12', '#123456789', 'red']) {
      expect(emailPalette('light', { button: value }).button).toBe(emailPalettes.light.button);
    }
  });

  it('never adds a key the palette inherits, such as toString', () => {
    const palette = emailPalette(
      'light',
      JSON.parse('{"toString":"#ffffff","constructor":"#000000","__proto__":"#111111"}') as Record<
        string,
        string
      >,
    );
    expect(Object.keys(palette)).toEqual(Object.keys(emailPalettes.light));
    expect(() => String(palette)).not.toThrow();
  });
});

describe('the email palette build', () => {
  it('throws a TokenError when a role resolves to something other than hex', () => {
    const tokens = new Map(model.tokens);
    const raised = tokens.get('surface.raised')!;
    tokens.set('surface.raised', {
      ...raised,
      axis: null,
      values: undefined,
      references: new Set<string>(),
      value: { colorSpace: 'srgb', components: [1, 1, 1], alpha: 0.5, hex: '#ffffff' },
    });
    expect(() => build({ ...model, tokens })).toThrow(TokenError);
    expect(() => build({ ...model, tokens })).toThrow(/Email role card \(surface\.raised\)/);
  });
});
