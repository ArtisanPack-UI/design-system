/**
 * Email templates (#185, D-086): the HTML part's layout for email clients,
 * dark clients, RTL, escaping and safe links, and the plain-text part from
 * the same data.
 */
import { emailFontFamily, emailPalettes } from '@artisanpack-ui/tokens/email';

import {
  EMAIL_STRINGS,
  type EmailDocument,
  emailChangeText,
  emailUnsubscribeHeaders,
  escapeEmailHtml,
  renderEmailHtml,
  renderEmailText,
  safeEmailHref,
  wrapEmailText,
} from '../src/data/email';

const range = 'https://acme.com/analytics?site=acme-com&range=2026-12-07..2026-12-13';

const digest: EmailDocument = {
  lang: 'en',
  subject: 'acme.com this week: sessions up 12.4%',
  preheader: 'Sessions up 12.4%, mostly from organic search. 312 conversions.',
  brand: 'ArtisanPack Analytics',
  title: 'Weekly digest · acme.com',
  subtitle: '7–13 Dec 2026 · compared with 30 Nov – 6 Dec',
  blocks: [
    {
      type: 'stats',
      items: [
        {
          label: 'Sessions',
          value: '6,240',
          href: range,
          change: { direction: 'up', text: '+12.4%' },
        },
        {
          label: 'Page views',
          value: '13,480',
          href: range,
          change: { direction: 'up', text: '+9.1%' },
        },
        {
          label: 'Conversions',
          value: '312',
          href: range,
          change: { direction: 'up', text: '+18.2%' },
        },
        {
          label: 'Engaged-session rate',
          value: '59.1%',
          href: range,
          change: { direction: 'up', text: '+0.8 pp' },
        },
      ],
    },
    {
      type: 'summary',
      ai: true,
      heading: 'Summary',
      text: 'Sessions rose 12.4% on the week before, mostly from organic search, which brought 410 more.',
      note: "Written by AI from this report's totals.",
      link: { label: 'See the figures', href: `${range}&explain=summary` },
    },
    {
      type: 'rows',
      heading: 'Top movers',
      rows: [
        {
          label: 'Organic search',
          value: '+410 sessions',
          href: `${range}&f=channel:is:organic`,
        },
        {
          label: 'Mobile engaged-session rate',
          value: '−1.4 pp',
          change: { direction: 'down', text: '−1.4 pp' },
        },
      ],
    },
    {
      type: 'rows',
      heading: 'Revenue',
      source: 'from artisanpack-ui/ecommerce-analytics',
      rows: [{ label: 'Revenue', value: '$3,010', change: { direction: 'up', text: '+8%' } }],
    },
    { type: 'button', label: 'Open Overview for 7–13 Dec', href: range },
  ],
  footer: {
    reason: 'You get this because you subscribed to the weekly digest for acme.com on 2 Oct 2026.',
    links: [
      { label: 'Manage digests', href: 'https://acme.com/analytics/digests' },
      { label: 'Unsubscribe', href: 'https://acme.com/analytics/digests/unsubscribe?t=abc' },
    ],
    sender: 'Sent by ArtisanPack Analytics on acme.com for Acme Inc.',
  },
};

const light = emailPalettes.light;
const dark = emailPalettes.dark;

describe('renderEmailHtml', () => {
  const html = renderEmailHtml(digest);

  it('is a whole document that dark clients can switch', () => {
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    expect(html).toContain('<meta name="supported-color-schemes" content="light dark">');
    expect(html).toContain('<title>acme.com this week: sessions up 12.4%</title>');
    expect(html).toContain('@media (prefers-color-scheme: dark) {');
    expect(html).toContain(
      `.apui-email-card { background-color: ${dark.card} !important; border-color: ${dark.border} !important; }`,
    );
    expect(html).toContain(`.apui-email-text { color: ${dark.text} !important; }`);
    expect(html).toContain(`[data-ogsc] .apui-email-text { color: ${dark.text} !important; }`);
    expect(html).toContain(
      `[data-ogsb] .apui-email-page { background-color: ${dark.page} !important; }`,
    );
  });

  it('writes the light palette inline, as fixed colours, with no custom properties', () => {
    expect(html).toContain(`background-color: ${light.card}`);
    expect(html).toContain(`color: ${light.link}`);
    expect(html).not.toMatch(/var\(--/);
    expect(html).toContain(emailFontFamily);
  });

  it('writes the dark palette inline when asked, for previews', () => {
    const preview = renderEmailHtml(digest, { theme: 'dark' });
    expect(preview).toContain(`bgcolor="${dark.card}"`);
    expect(preview).not.toContain(`bgcolor="${light.card}"`);
  });

  it('is a fluid table layout at most 600px wide', () => {
    expect(html).toContain('role="presentation"');
    expect(html).toMatch(/class="apui-email apui-email-card"[^>]*max-width: 600px/);
    expect(html).toContain('<!--[if mso]><table role="presentation" align="center" width="600"');
  });

  it('sets headline numbers four across at 600px and two at 360px without media queries', () => {
    const cells = html.match(
      /data-part="stat" style="display: inline-block; width: 100%; max-width: (\d+)px/g,
    );
    expect(cells).toHaveLength(4);
    const width = Number(/max-width: (\d+)px/.exec(cells![0]!)![1]);
    // The cells' row is the card less 24px of padding and its 1px border a side.
    expect(width * 4).toBeLessThanOrEqual(600 - 26);
    expect(width * 2).toBeLessThanOrEqual(360 - 26);
    expect(width * 3).toBeGreaterThan(360 - 26);
    expect(html).not.toMatch(/@media \(max-width/);
    expect(html).toContain('<td width="143" valign="top">');
  });

  it('hides the preheader', () => {
    expect(html).toMatch(
      /data-part="preheader" style="display: none;[^"]*mso-hide: all;">Sessions up 12.4%/,
    );
  });

  it('never shows a change by colour or arrow alone', () => {
    expect(html).toContain(
      `<span class="apui-email-positive" style="color: ${light.positive}; white-space: nowrap;"><span aria-hidden="true">▲</span> <span dir="ltr">+12.4%</span></span>`,
    );
    expect(html).toContain(`<span aria-hidden="true">▼</span> <span dir="ltr">−1.4 pp</span>`);
    expect(html).toContain(`color: ${light.negative}`);
  });

  it('links every number and labels AI-written text', () => {
    expect(html).toContain(`<a href="${escapeEmailHtml(range)}" class="apui-email-link"`);
    expect(html).toContain('<span aria-hidden="true">✦</span> AI</span> Sessions rose');
    expect(html).toContain('· from artisanpack-ui/ecommerce-analytics');
  });

  it('renders a bulletproof button with a VML fallback for Outlook', () => {
    expect(html).toContain(`bgcolor="${light.button}"`);
    expect(html).toContain('<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml"');
    expect(html).toContain('<!--[if !mso]><!--><a href=');
    expect(html).toContain(`color: ${light.buttonText}; text-decoration: none;`);
  });

  it('flips alignment in RTL and keeps figures isolated', () => {
    const rtl = renderEmailHtml({ ...digest, lang: 'ar', dir: 'rtl' });
    expect(rtl).toContain('<html lang="ar" dir="rtl"');
    expect(rtl).toMatch(/data-part="header"[^>]*align="right"/);
    expect(rtl).toContain('padding-right: 12px;');
    expect(rtl).not.toMatch(/data-part="header"[^>]*align="left"/);
    expect(rtl).toContain('<span dir="ltr">+12.4%</span>');
  });

  it('escapes every piece of text', () => {
    const out = renderEmailHtml({
      title: '<script>alert(1)</script>',
      blocks: [
        { type: 'paragraph', text: '"><img src=x onerror=alert(1)>' },
        { type: 'rows', heading: 'Pages', rows: [{ label: '/a?b=<i>', value: '1 & 2' }] },
      ],
    });
    expect(out).not.toContain('<script>alert');
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(out).toContain('1 &amp; 2');
  });

  it('only links http, https and mailto addresses', () => {
    const out = renderEmailHtml({
      title: 'Links',
      blocks: [
        {
          type: 'rows',
          heading: 'Rows',
          rows: [
            { label: 'Script', value: '1', href: 'javascript:alert(1)' },
            { label: 'Data', value: '2', href: 'data:text/html,<b>x</b>' },
            { label: 'Spaced', value: '3', href: 'https://acme.com/a b' },
            { label: 'Quote', value: '4', href: 'https://acme.com/"onmouseover="x' },
          ],
        },
        { type: 'button', label: 'Go', href: 'javascript:alert(1)' },
      ],
      footer: { links: [{ label: 'Mail us', href: 'mailto:help@acme.com' }] },
    });
    expect(out).not.toMatch(/javascript:|data:text/);
    expect(out).not.toContain('a b"');
    expect(out).not.toContain('"onmouseover');
    expect(out).toContain('&quot;onmouseover=&quot;x');
    expect(out).not.toContain('data-part="button"');
    expect(out).toContain('<a href="mailto:help@acme.com"');
    expect(out).toContain('>Script</td>');
  });

  it('leaves out blocks with nothing to show', () => {
    const out = renderEmailHtml({
      title: 'Empty',
      blocks: [
        { type: 'stats', items: [] },
        { type: 'summary', text: '  ' },
        { type: 'rows', heading: 'Rows', rows: [] },
        // @ts-expect-error an unknown block is ignored
        { type: 'nope', text: 'x' },
      ],
    });
    expect(out).not.toMatch(/data-part="(stats|summary|section)"/);
  });

  it('renders the card alone as a fragment', () => {
    const fragment = renderEmailHtml(digest, { fragment: true });
    expect(fragment).not.toContain('<!DOCTYPE');
    expect(fragment).not.toContain('<style>');
    expect(fragment).toContain('data-part="root"');
  });

  it('lays hex overrides over the palette and clamps the width', () => {
    const out = renderEmailHtml(digest, { palette: { button: '#0b7a75' }, width: 2000 });
    expect(out).toContain('bgcolor="#0b7a75"');
    expect(out).toContain('max-width: 800px');
  });

  it('shows a notice in its tone, with the edge on the start side', () => {
    const out = renderEmailHtml({
      title: 'Notice',
      dir: 'rtl',
      blocks: [
        {
          type: 'notice',
          tone: 'warning',
          title: 'No data since 3 Dec.',
          text: 'Numbers are probably incomplete.',
        },
      ],
    });
    expect(out).toContain(`bgcolor="${light.warning}"`);
    expect(out).toContain(`border-right: 4px solid ${light.warningBorder}`);
    expect(out).toContain('<strong style="font-weight: 600;">No data since 3 Dec.</strong>');
  });
});

describe('renderEmailText', () => {
  const text = renderEmailText(digest);

  it('has the same content in words, with headings in capitals', () => {
    expect(text).toContain('ArtisanPack Analytics\nWeekly digest · acme.com\n7–13 Dec 2026');
    expect(text).toContain('HEADLINE NUMBERS\nSessions 6,240 up 12.4%\n' + range);
    expect(text).toContain('SUMMARY\n[AI] Sessions rose 12.4%');
    expect(text).toContain('TOP MOVERS\n- Organic search: +410 sessions\n  ' + range);
    expect(text).toContain('- Mobile engaged-session rate: −1.4 pp, down 1.4 pp');
    expect(text).toContain('REVENUE (from artisanpack-ui/ecommerce-analytics)');
  });

  it('puts a long address on its own line and the footer after --', () => {
    expect(text).toContain(`See the figures:\n${range}&explain=summary`);
    expect(text).toMatch(/\n--\nYou get this because/);
    expect(text).toContain('Manage digests: https://acme.com/analytics/digests');
    expect(text.endsWith('\n')).toBe(true);
  });

  it('wraps lines at the line length but never breaks an address', () => {
    for (const line of text.split('\n')) {
      if (!/https?:/.test(line)) expect(line.length).toBeLessThanOrEqual(72);
    }
  });

  it('leaves out unsafe addresses and keeps the words', () => {
    const out = renderEmailText({
      title: 'T',
      blocks: [
        {
          type: 'rows',
          heading: 'Rows',
          rows: [{ label: 'Bad', value: '1', href: 'javascript:alert(1)' }],
        },
        { type: 'button', label: 'Go', href: 'javascript:alert(1)' },
      ],
    });
    expect(out).not.toContain('javascript:');
    expect(out).toContain('- Bad: 1');
    expect(out).not.toContain('Go');
  });

  it('translates the words it adds', () => {
    const out = renderEmailText(digest, {
      strings: { up: 'hausse de {value}', statsHeading: 'Chiffres clés', link: '{label} : {url}' },
    });
    expect(out).toContain('CHIFFRES CLÉS');
    expect(out).toContain('Sessions 6,240 hausse de 12.4%');
    expect(out).toContain('Manage digests :');
  });
});

describe('helpers', () => {
  it('words changes', () => {
    expect(emailChangeText({ direction: 'up', text: '+12.4%' })).toBe('up 12.4%');
    expect(emailChangeText({ direction: 'down', text: '−1.4 pp' })).toBe('down 1.4 pp');
    expect(emailChangeText({ direction: 'flat', text: '0%' })).toBe('no change (0%)');
    expect(EMAIL_STRINGS.ai).toBe('AI');
  });

  it('accepts only safe addresses', () => {
    expect(safeEmailHref('https://acme.com/x')).toBe('https://acme.com/x');
    expect(safeEmailHref(' mailto:a@b.c ')).toBe('mailto:a@b.c');
    expect(safeEmailHref('javascript:alert(1)')).toBeNull();
    expect(safeEmailHref('//acme.com')).toBeNull();
    expect(safeEmailHref('https://acme.com/\nx')).toBeNull();
    expect(safeEmailHref(42)).toBeNull();
  });

  it('wraps on words', () => {
    expect(wrapEmailText('one two three four', 9)).toBe('one two\nthree\nfour');
    expect(wrapEmailText('aaaaaaaaaaaa b', 5)).toBe('aaaaaaaaaaaa\nb');
  });

  it('builds the one-click unsubscribe headers', () => {
    expect(emailUnsubscribeHeaders('https://acme.com/u?t=1', 'mailto:u@acme.com')).toEqual({
      'List-Unsubscribe': '<https://acme.com/u?t=1>, <mailto:u@acme.com>',
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
    expect(emailUnsubscribeHeaders(null, 'mailto:u@acme.com')).toEqual({
      'List-Unsubscribe': '<mailto:u@acme.com>',
    });
    expect(emailUnsubscribeHeaders('http://acme.com/u')).toEqual({});
    expect(emailUnsubscribeHeaders('https://acme.com/u\r\nBcc: x@y.z')).toEqual({});
  });
});

describe('renderEmailText line length', () => {
  const long = 'Weekly summary '.repeat(6).trim();
  const text = renderEmailText(
    {
      title: 'Digest',
      blocks: [
        { type: 'stats', heading: long, items: [{ label: 'Sessions', value: '6,240' }] },
        { type: 'summary', heading: long, text: 'Sessions rose.' },
        {
          type: 'rows',
          heading: 'Top movers',
          source: 'from artisanpack-ui/ecommerce-analytics',
          rows: [
            {
              label: 'A rather long row label that goes on and on past the limit',
              value: '+410 sessions',
              href: 'https://example.com/analytics/acquisition?site=acme-com&range=2026-12-07..2026-12-13',
            },
          ],
        },
      ],
    },
    { lineLength: 40 },
  );
  const lines = text.split('\n');

  it('wraps headings and rows, continuation indent included, but never an address', () => {
    for (const line of lines) {
      if (/https?:\/\//.test(line)) continue;
      expect(line.length, line).toBeLessThanOrEqual(40);
    }
    expect(lines).toContain(
      '  https://example.com/analytics/acquisition?site=acme-com&range=2026-12-07..2026-12-13',
    );
  });

  it('starts a row with a bullet and indents its continuation', () => {
    const start = lines.findIndex((line) => line.startsWith('- A rather long'));
    expect(start).toBeGreaterThan(-1);
    expect(lines[start + 1]).toMatch(/^ {2}\S/);
  });
});

describe('Laravel-style locales', () => {
  const doc: EmailDocument = {
    lang: 'pt_BR',
    title: 't',
    blocks: [{ type: 'stats', heading: 'números', items: [{ label: 'a', value: '1' }] }],
  };

  it('renders the plain-text part for pt_BR without throwing', () => {
    expect(() => renderEmailText(doc)).not.toThrow();
    expect(renderEmailText(doc)).toContain('NÚMEROS');
  });

  it('writes a BCP 47 lang tag in the HTML part', () => {
    const html = renderEmailHtml(doc);
    expect(html).toContain('lang="pt-BR"');
    expect(html).not.toContain('pt_BR');
  });
});

describe('inherited names and decoration', () => {
  it('writes no inherited member for an unknown change direction', () => {
    const html = renderEmailHtml({
      title: 't',
      blocks: [
        {
          type: 'stats',
          items: [
            {
              label: 'a',
              value: '1',
              change: { text: '+1', direction: 'constructor' as unknown as 'up' },
            },
          ],
        },
      ],
    });
    expect(html).not.toContain('function');
    expect(html).not.toContain('[native code]');
  });

  it('hides the AI badge star from screen readers', () => {
    const html = renderEmailHtml({
      title: 't',
      blocks: [{ type: 'summary', ai: true, text: 'Sessions rose.' }],
    });
    expect(html).toContain('<span aria-hidden="true">✦</span> ');
  });
});

describe('wrapEmailText in scripts without spaces', () => {
  it('breaks a long Japanese run at the line length, counted in graphemes', () => {
    const text = '日本語'.repeat(60);
    const lines = wrapEmailText(text, 72).split('\n');
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(Array.from(line).length).toBeLessThanOrEqual(72);
    expect(lines.join('')).toBe(text);
  });

  it('keeps the indent on every broken line', () => {
    const lines = wrapEmailText('概要 ' + '漢字'.repeat(50), 40, '  ').split('\n');
    expect(lines[0]!.startsWith('  概要 ')).toBe(true);
    for (const line of lines) {
      expect(line.startsWith('  ')).toBe(true);
      expect(Array.from(line).length).toBeLessThanOrEqual(40);
    }
  });

  it('never breaks an address', () => {
    const url = 'https://example.jp/' + '日本'.repeat(60);
    expect(wrapEmailText(`見る ${url}`, 72).split('\n')).toEqual(['見る', url]);
  });
});
