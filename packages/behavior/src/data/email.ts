/**
 * Email templates (#185, G79, D-086): a structured email, rendered as an
 * HTML part and a plain-text part from the same data.
 *
 * Email clients are not browsers, so the HTML part is written for them:
 *
 * - A table layout with every style inline, in fixed hex colours from the
 *   tokens' email palette (`@artisanpack-ui/tokens/email`). Nothing reads a
 *   custom property or a class to look right.
 * - Light by default. Clients that honour `prefers-color-scheme` (Apple
 *   Mail, iOS, Outlook for Mac) switch to the dark palette through a
 *   `<style>` block of `!important` class rules; Outlook.com gets the same
 *   rules under `[data-ogsc]` and `[data-ogsb]`. `theme: 'dark'` writes the
 *   dark palette inline instead, for previews.
 * - The system font stack after the brand face, so it reads well with no
 *   web font.
 * - 600px wide at most and fluid under that. The headline numbers are
 *   inline blocks that sit four across at 600px and wrap to two across at
 *   360px with no media query (Gmail's apps ignore them), with ghost tables
 *   so Outlook for Windows keeps them in a row.
 * - `dir` and `lang` on the document: alignment follows the direction, and
 *   labels, values and changes are isolated so numbers and paths read the
 *   right way round in RTL.
 * - A hidden preheader, the line a mail app shows after the subject.
 * - A bulletproof button: a padded link in a coloured table cell, with a
 *   VML round rectangle for Outlook for Windows.
 * - A change is never colour or an arrow alone: ▲ and ▼ are hidden from
 *   screen readers beside the signed figure, and the plain-text part writes
 *   "up 12.4%" and "down 1.4 pp".
 *
 * Every piece of text is escaped, and a link is kept only when its address
 * is `http:`, `https:` or `mailto:`; anything else is shown as plain text,
 * so data from a report or a user can never inject markup or a script URL.
 *
 * The plain-text part has the same content: headings in capitals, rows as
 * "-" bullets, each link's address on its own line, lines wrapped at 72
 * characters (addresses are never broken), and `--` before the footer.
 *
 * All the words the renderer adds itself are in `EMAIL_STRINGS`; pass
 * `strings` to translate them. Livewire UI Components ports this renderer to
 * PHP for Blade mail views; React and Vue call it on the server.
 */
import {
  emailFontFamily,
  emailPalette,
  type EmailPalette,
  type EmailRole,
  type EmailTheme,
} from '@artisanpack-ui/tokens/email';
import { normalizeLocale } from '../i18n';
import { graphemes } from './truncate-middle';

export type { EmailPalette, EmailRole, EmailTheme };

/** The words the renderer adds. Translate them through `strings`. */
export const EMAIL_STRINGS = {
  /** A rise, in the plain-text part; `{value}` is the figure without its sign. */
  up: 'up {value}',
  /** A fall, in the plain-text part. */
  down: 'down {value}',
  /** No change, in the plain-text part. */
  flat: 'no change ({value})',
  /** The badge before AI-written text. */
  ai: 'AI',
  /** The plain-text heading for the headline numbers when the block has none. */
  statsHeading: 'Headline numbers',
  /** A link in the plain-text part: its words, then its address. */
  link: '{label}: {url}',
} as const;

export type EmailStrings = { [K in keyof typeof EMAIL_STRINGS]: string };

/** Which way a figure moved. */
export type EmailChangeDirection = 'up' | 'down' | 'flat';

/** A figure's change, such as `{ direction: 'up', text: '+12.4%' }`. */
export interface EmailChange {
  direction: EmailChangeDirection;
  /** The change as shown, signed: `+12.4%`, `−1.4 pp`. */
  text: string;
  /**
   * Whether the move is good news, which picks its colour. Defaults to
   * positive for up, negative for down and neutral for flat; a rise in
   * bounce rate passes `negative`.
   */
  sentiment?: 'positive' | 'negative' | 'neutral';
}

/** A link: its words and its address. */
export interface EmailLink {
  label: string;
  href: string;
}

/** One headline number. */
export interface EmailStat {
  label: string;
  value: string;
  /** Where the number links: every number in a report email should. */
  href?: string;
  change?: EmailChange;
}

/** One row of a section: a label, its figure and the change. */
export interface EmailRow {
  label: string;
  value: string;
  /** The label's link. */
  href?: string;
  change?: EmailChange;
}

/** The headline numbers, four across at 600px and two at 360px. */
export interface EmailStatsBlock {
  type: 'stats';
  items: EmailStat[];
  /** A heading shown above them; the plain-text part uses `statsHeading` without one. */
  heading?: string;
}

/** A summary paragraph, optionally written by AI and labelled so. */
export interface EmailSummaryBlock {
  type: 'summary';
  text: string;
  heading?: string;
  /** Shows the AI badge before the text. */
  ai?: boolean;
  /** A muted line under it, such as "Written by AI from this report's totals." */
  note?: string;
  /** A link after the note, such as "See the figures". */
  link?: EmailLink;
}

/** A notice on a tinted band, such as "Bots included" or "No data since 3 Dec". */
export interface EmailNoticeBlock {
  type: 'notice';
  tone?: 'info' | 'warning';
  title?: string;
  text: string;
}

/** A section of rows under a heading, such as "Top movers" or "Goals". */
export interface EmailRowsBlock {
  type: 'rows';
  heading: string;
  /** A muted note after the heading, such as "from artisanpack-ui/ecommerce-analytics". */
  source?: string;
  rows: EmailRow[];
}

/** A plain paragraph. */
export interface EmailParagraphBlock {
  type: 'paragraph';
  text: string;
  muted?: boolean;
}

/** The call to action. Without a usable address it isn't rendered. */
export interface EmailButtonBlock {
  type: 'button';
  label: string;
  href: string;
}

export type EmailBlock =
  | EmailStatsBlock
  | EmailSummaryBlock
  | EmailNoticeBlock
  | EmailRowsBlock
  | EmailParagraphBlock
  | EmailButtonBlock;

/** The footer: why they get it, how to stop, who sent it. */
export interface EmailFooter {
  /** "You get this because you subscribed to the weekly digest for acme.com." */
  reason?: string;
  /** Manage and Unsubscribe, at least. */
  links?: EmailLink[];
  /** "Sent by ArtisanPack Analytics on acme.com for Acme Inc." */
  sender?: string;
}

/** A whole email. */
export interface EmailDocument {
  /** The document language. @defaultValue 'en' */
  lang?: string;
  /** @defaultValue 'ltr' */
  dir?: 'ltr' | 'rtl';
  /** The `<title>`; the subject is a good choice. Defaults to `title`. */
  subject?: string;
  /** The hidden line a mail app shows after the subject. */
  preheader?: string;
  /** The small line above the title, such as the product name. */
  brand?: string;
  title: string;
  /** The line under the title, such as the range and the comparison. */
  subtitle?: string;
  blocks: EmailBlock[];
  footer?: EmailFooter;
}

/** Options for `renderEmailHtml` and `renderEmailText`. */
export interface EmailRenderOptions {
  /** The palette written inline. Dark clients switch either way. @defaultValue 'light' */
  theme?: EmailTheme;
  /** Hex overrides for the light palette, such as a brand preset's button. */
  palette?: Partial<Record<EmailRole, string>>;
  /** Hex overrides for the dark palette. */
  darkPalette?: Partial<Record<EmailRole, string>>;
  /** The widest the email gets, in px, from 320 to 800. @defaultValue 600 */
  width?: number;
  /** Returns the email's table alone, without the document or its `<style>`, for previews. */
  fragment?: boolean;
  /** The plain-text part's line length, from 40 to 200. @defaultValue 72 */
  lineLength?: number;
  /** Overrides for `EMAIL_STRINGS`. */
  strings?: Partial<EmailStrings>;
}

/** The headers that let a mail app show its own unsubscribe button. */
export interface EmailUnsubscribeHeaders {
  'List-Unsubscribe'?: string;
  'List-Unsubscribe-Post'?: string;
}

/** The scheme every class the renderer writes starts with. */
export const EMAIL_CLASS = 'apui-email';

const DEFAULT_WIDTH = 600;
const DEFAULT_LINE = 72;
const ARROWS: Record<EmailChangeDirection, string> = { up: '▲', down: '▼', flat: '' };

/** Text with its whitespace collapsed, '' for anything that isn't text. */
function clean(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

/** Escapes text for an HTML body or a quoted attribute. */
export function escapeEmailHtml(value: unknown): string {
  return clean(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * The address when it may be linked: `http:`, `https:` or `mailto:`, with
 * no whitespace or control characters. Anything else is `null`.
 */
export function safeEmailHref(href: unknown): string | null {
  if (typeof href !== 'string') return null;
  const url = href.trim();
  // eslint-disable-next-line no-control-regex
  if (!url || /[\s\u0000-\u001f\u007f]/.test(url)) return null;
  return /^(https?:\/\/[^/]|mailto:)/i.test(url) ? url : null;
}

const clampNumber = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;

/** A change's figure without its sign, for "up {value}". */
function unsigned(text: string): string {
  return text.replace(/^[+\-−–]\s*/, '');
}

function sentimentOf(change: EmailChange): 'positive' | 'negative' | 'neutral' {
  if (change.sentiment) return change.sentiment;
  return change.direction === 'up'
    ? 'positive'
    : change.direction === 'down'
      ? 'negative'
      : 'neutral';
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? (values[key] ?? match) : match,
  );
}

/** A change's direction: `up`, `down`, or `flat` for anything else (never an inherited name). */
function directionOf(change: EmailChange): EmailChangeDirection {
  return change.direction === 'up' || change.direction === 'down' ? change.direction : 'flat';
}

/** A change in words, for the plain-text part: "up 12.4%". */
export function emailChangeText(change: EmailChange, strings: Partial<EmailStrings> = {}): string {
  const all = { ...EMAIL_STRINGS, ...strings };
  const value = unsigned(clean(change.text));
  return clean(fill(all[directionOf(change)], { value }));
}

/* ---------------------------------------------------------------- HTML part */

interface Context {
  palette: EmailPalette;
  strings: EmailStrings;
  start: 'left' | 'right';
  end: 'left' | 'right';
  width: number;
}

/** A role's colour class: the dark `<style>` block targets these. */
const cls = (...roles: string[]) => roles.map((role) => `${EMAIL_CLASS}-${role}`).join(' ');

const font = (size: number, line: number, extra = '') =>
  `font-family: ${emailFontFamily}; font-size: ${size}px; line-height: ${line}px;${extra ? ` ${extra}` : ''}`;

function link(context: Context, label: string, href: string | undefined, extra = ''): string {
  const text = escapeEmailHtml(label);
  const url = safeEmailHref(href);
  if (!url) return text;
  return `<a href="${escapeEmailHtml(url)}" class="${cls('link')}" style="color: ${context.palette.link}; text-decoration: underline;${extra ? ` ${extra}` : ''}">${text}</a>`;
}

function change(context: Context, value: EmailChange | undefined): string {
  if (!value || !clean(value.text)) return '';
  const sentiment = sentimentOf(value);
  const role =
    sentiment === 'positive' ? 'positive' : sentiment === 'negative' ? 'negative' : 'muted';
  const color = context.palette[role];
  const arrow = ARROWS[directionOf(value)];
  return `<span class="${cls(role)}" style="color: ${color}; white-space: nowrap;">${arrow ? `<span aria-hidden="true">${arrow}</span> ` : ''}<span dir="ltr">${escapeEmailHtml(value.text)}</span></span>`;
}

/** One body row of the card: a cell with the card's side padding. */
function section(context: Context, content: string, part?: string): string {
  const scope = part ? `data-scope="email" data-part="${part}" ` : '';
  return `<tr><td ${scope}class="${cls('text')}" align="${context.start}" style="padding: 20px 24px 0; text-align: ${context.start}; color: ${context.palette.text}; ${font(16, 24)}">${content}</td></tr>`;
}

function heading(context: Context, text: string, source?: string): string {
  const note = clean(source)
    ? ` <span class="${cls('muted')}" style="font-size: 12px; font-weight: 400; color: ${context.palette.muted};">· ${escapeEmailHtml(source)}</span>`
    : '';
  return `<h2 class="${cls('text')}" style="margin: 0 0 8px; color: ${context.palette.text}; ${font(16, 22, 'font-weight: 600;')}">${escapeEmailHtml(text)}${note}</h2>`;
}

function statsBlock(context: Context, block: EmailStatsBlock): string {
  const items = (block.items ?? []).filter((item) => clean(item.label) || clean(item.value));
  if (!items.length) return '';
  // The card's padding (12px a side) and its 1px border a side: four cells must fit what's left.
  const inner = context.width - 24 - 2;
  const cell = Math.floor(inner / 4);
  const { palette } = context;
  const stats = items.map((item, index) => {
    const value = link(context, item.value, item.href);
    const delta = change(context, item.change);
    const ghost =
      index === 0
        ? `<!--[if mso]><table role="presentation" width="${inner}" cellpadding="0" cellspacing="0" border="0"><tr><td width="${cell}" valign="top"><![endif]-->`
        : index % 4 === 0
          ? `<!--[if mso]></td></tr><tr><td width="${cell}" valign="top"><![endif]-->`
          : `<!--[if mso]></td><td width="${cell}" valign="top"><![endif]-->`;
    return `${ghost}<div class="${cls('stat')}" data-scope="email" data-part="stat" style="display: inline-block; width: 100%; max-width: ${cell}px; vertical-align: top; text-align: ${context.start};"><div style="padding: 12px;"><div class="${cls('muted')}" style="color: ${palette.muted}; ${font(12, 16)}" dir="auto">${escapeEmailHtml(item.label)}</div><div class="${cls('text')}" style="color: ${palette.text}; ${font(24, 30, 'font-weight: 600;')}" dir="auto">${value}</div>${delta ? `<div style="${font(13, 18)}">${delta}</div>` : ''}</div></div>`;
  });
  const title = clean(block.heading)
    ? `<tr><td align="${context.start}" style="padding: 20px 24px 0; text-align: ${context.start};">${heading(context, block.heading!)}</td></tr>`
    : '';
  return `${title}<tr><td data-scope="email" data-part="stats" align="${context.start}" style="padding: 12px 12px 0; font-size: 0; text-align: ${context.start};">${stats.join('')}<!--[if mso]></td></tr></table><![endif]--></td></tr>`;
}

function summaryBlock(context: Context, block: EmailSummaryBlock): string {
  if (!clean(block.text)) return '';
  const { palette } = context;
  const badge = block.ai
    ? `<span class="${cls('badge')}" style="display: inline-block; padding: 2px 8px; border-radius: 9999px; background-color: ${palette.badge}; color: ${palette.badgeText}; ${font(12, 16, 'font-weight: 600;')}"><span aria-hidden="true">✦</span> ${escapeEmailHtml(context.strings.ai)}</span> `
    : '';
  const title = clean(block.heading) ? heading(context, block.heading!) : '';
  const note = clean(block.note) || block.link;
  const noteLine = note
    ? `<p class="${cls('muted')}" style="margin: 0; color: ${palette.muted}; ${font(12, 18)}">${escapeEmailHtml(block.note)}${block.link ? `${clean(block.note) ? ' ' : ''}${link(context, block.link.label, block.link.href)}` : ''}</p>`
    : '';
  return section(
    context,
    `${title}<p style="margin: 0 0 6px;" dir="auto">${badge}${escapeEmailHtml(block.text)}</p>${noteLine}`,
    'summary',
  );
}

function noticeBlock(context: Context, block: EmailNoticeBlock): string {
  if (!clean(block.text)) return '';
  const { palette } = context;
  const tone = block.tone === 'warning' ? 'warning' : 'info';
  const bg = palette[tone];
  const fg = palette[tone === 'warning' ? 'warningText' : 'infoText'];
  const edge = palette[tone === 'warning' ? 'warningBorder' : 'infoBorder'];
  const side = context.start === 'left' ? 'border-left' : 'border-right';
  const title = clean(block.title)
    ? `<strong style="font-weight: 600;">${escapeEmailHtml(block.title)}</strong> `
    : '';
  return `<tr><td style="padding: 16px 24px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td data-scope="email" data-part="notice" class="${cls(tone, `${tone}-text`, `${tone}-border`)}" bgcolor="${bg}" align="${context.start}" style="padding: 12px 16px; ${side}: 4px solid ${edge}; border-radius: 6px; background-color: ${bg}; color: ${fg}; text-align: ${context.start}; ${font(14, 20)}" dir="auto">${title}${escapeEmailHtml(block.text)}</td></tr></table></td></tr>`;
}

function rowsBlock(context: Context, block: EmailRowsBlock): string {
  const rows = (block.rows ?? []).filter((row) => clean(row.label));
  if (!rows.length || !clean(block.heading)) return '';
  const { palette } = context;
  const cell = (align: 'left' | 'right', extra = '') =>
    `class="${cls('text', 'border')}" align="${align}" style="padding: 8px 0; border-top: 1px solid ${palette.border}; text-align: ${align}; color: ${palette.text}; ${font(14, 20)}${extra ? ` ${extra}` : ''}"`;
  const body = rows
    .map((row) => {
      const delta = change(context, row.change);
      return `<tr data-scope="email" data-part="row"><td ${cell(context.start)} dir="auto">${link(context, row.label, row.href)}</td><td ${cell(context.end, `white-space: nowrap; padding-${context.start}: 12px;`)}><b dir="auto">${escapeEmailHtml(row.value)}</b>${delta ? ` ${delta}` : ''}</td></tr>`;
    })
    .join('');
  return section(
    context,
    `${heading(context, block.heading, block.source)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${body}</table>`,
    'section',
  );
}

function paragraphBlock(context: Context, block: EmailParagraphBlock): string {
  if (!clean(block.text)) return '';
  const color = block.muted ? context.palette.muted : context.palette.text;
  return section(
    context,
    `<p class="${cls(block.muted ? 'muted' : 'text')}" style="margin: 0; color: ${color};" dir="auto">${escapeEmailHtml(block.text)}</p>`,
  );
}

function buttonBlock(context: Context, block: EmailButtonBlock): string {
  const url = safeEmailHref(block.href);
  const label = escapeEmailHtml(block.label);
  if (!url || !label) return '';
  const { palette } = context;
  const href = escapeEmailHtml(url);
  // Wide enough for the label in Outlook's VML, which doesn't size to its text.
  const vmlWidth = Math.max(120, Math.min(context.width - 48, clean(block.label).length * 8 + 40));
  return `<tr><td data-scope="email" data-part="button" align="${context.start}" style="padding: 24px; text-align: ${context.start};"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${context.start}"><tr><td class="${cls('button')}" bgcolor="${palette.button}" style="border-radius: 6px; background-color: ${palette.button};"><!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${href}" style="height: 40px; v-text-anchor: middle; width: ${vmlWidth}px;" arcsize="15%" stroke="f" fillcolor="${palette.button}"><w:anchorlock/><center style="color: ${palette.buttonText}; ${font(14, 20, 'font-weight: 600;')}">${label}</center></v:roundrect><![endif]--><!--[if !mso]><!--><a href="${href}" class="${cls('button-text')}" style="display: inline-block; padding: 10px 18px; border-radius: 6px; color: ${palette.buttonText}; text-decoration: none; ${font(14, 20, 'font-weight: 600;')}">${label}</a><!--<![endif]--></td></tr></table></td></tr>`;
}

function footerBlock(context: Context, footer: EmailFooter | undefined): string {
  if (!footer) return '';
  const { palette } = context;
  const links = (footer.links ?? [])
    .filter((item) => clean(item.label))
    .map((item) => link(context, item.label, item.href));
  const lines = [
    escapeEmailHtml(footer.reason),
    links.join(' · '),
    escapeEmailHtml(footer.sender),
  ].filter(Boolean);
  if (!lines.length) return '';
  return `<tr><td data-scope="email" data-part="footer" class="${cls('muted', 'border')}" align="${context.start}" style="padding: 16px 24px 24px; border-top: 1px solid ${palette.border}; text-align: ${context.start}; color: ${palette.muted}; ${font(12, 18)}" dir="auto">${lines.join('<br>')}</td></tr>`;
}

const BLOCKS = {
  stats: statsBlock,
  summary: summaryBlock,
  notice: noticeBlock,
  rows: rowsBlock,
  paragraph: paragraphBlock,
  button: buttonBlock,
} as const;

/** The `<style>` block that switches dark clients to the dark palette. */
function darkStyles(dark: EmailPalette): string {
  const rules: [string, string][] = [
    ['page', `background-color: ${dark.page}`],
    ['card', `background-color: ${dark.card}; border-color: ${dark.border}`],
    ['text', `color: ${dark.text}`],
    ['muted', `color: ${dark.muted}`],
    ['link', `color: ${dark.link}`],
    ['positive', `color: ${dark.positive}`],
    ['negative', `color: ${dark.negative}`],
    ['border', `border-color: ${dark.border}`],
    ['button', `background-color: ${dark.button}`],
    ['button-text', `color: ${dark.buttonText}`],
    ['badge', `background-color: ${dark.badge}; color: ${dark.badgeText}`],
    ['info', `background-color: ${dark.info}`],
    ['info-text', `color: ${dark.infoText}`],
    ['info-border', `border-color: ${dark.infoBorder}`],
    ['warning', `background-color: ${dark.warning}`],
    ['warning-text', `color: ${dark.warningText}`],
    ['warning-border', `border-color: ${dark.warningBorder}`],
  ];
  const important = (declarations: string) =>
    declarations
      .split('; ')
      .map((declaration) => `${declaration} !important`)
      .join('; ');
  const block = (prefix: string, filter: (declarations: string) => boolean) =>
    rules
      .filter(([, declarations]) => filter(declarations))
      .map(
        ([role, declarations]) =>
          `${prefix}.${EMAIL_CLASS}-${role} { ${important(declarations)}; }`,
      )
      .join('\n');
  const any = () => true;
  return [
    ':root { color-scheme: light dark; supported-color-schemes: light dark; }',
    `@media (prefers-color-scheme: dark) {\n${block('', any)}\n}`,
    // Outlook.com marks its dark mode with these attributes and ignores the media query.
    block('[data-ogsc] ', (d) => d.startsWith('color') || d.startsWith('border')),
    block('[data-ogsb] ', (d) => d.startsWith('background')),
  ].join('\n');
}

function context(document: EmailDocument, options: EmailRenderOptions): Context {
  const theme: EmailTheme = options.theme === 'dark' ? 'dark' : 'light';
  const rtl = document.dir === 'rtl';
  return {
    palette: emailPalette(theme, theme === 'dark' ? options.darkPalette : options.palette),
    strings: { ...EMAIL_STRINGS, ...options.strings },
    start: rtl ? 'right' : 'left',
    end: rtl ? 'left' : 'right',
    width: clampNumber(options.width, 320, 800, DEFAULT_WIDTH),
  };
}

/**
 * The HTML part: a whole document, or with `fragment` the email's table
 * alone. Blocks with nothing to show are left out.
 */
export function renderEmailHtml(document: EmailDocument, options: EmailRenderOptions = {}): string {
  const ctx = context(document, options);
  const { palette, width } = ctx;
  const dir = document.dir === 'rtl' ? 'rtl' : 'ltr';
  const lang = escapeEmailHtml(normalizeLocale(document.lang) ?? '') || 'en';

  const header = [
    clean(document.brand)
      ? `<div class="${cls('muted')}" style="color: ${palette.muted}; ${font(13, 18, 'font-weight: 600; letter-spacing: .02em;')}">${escapeEmailHtml(document.brand)}</div>`
      : '',
    `<h1 class="${cls('text')}" style="margin: 4px 0 2px; color: ${palette.text}; ${font(22, 28, 'font-weight: 600;')}" dir="auto">${escapeEmailHtml(document.title)}</h1>`,
    clean(document.subtitle)
      ? `<div class="${cls('muted')}" style="color: ${palette.muted}; ${font(13, 18)}" dir="auto">${escapeEmailHtml(document.subtitle)}</div>`
      : '',
  ].join('');

  const body = (document.blocks ?? [])
    .map((block) => {
      const render = BLOCKS[block?.type as keyof typeof BLOCKS] as
        ((c: Context, b: EmailBlock) => string) | undefined;
      return render ? render(ctx, block) : '';
    })
    .join('');

  const card = `<!--[if mso]><table role="presentation" align="center" width="${width}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]--><table role="presentation" class="${EMAIL_CLASS} ${cls('card')}" data-scope="email" data-part="root" align="center" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${palette.card}" dir="${dir}" lang="${lang}" style="width: 100%; max-width: ${width}px; margin: 0 auto; background-color: ${palette.card}; border: 1px solid ${palette.border}; border-radius: 8px; text-align: ${ctx.start};"><tr><td data-scope="email" data-part="header" class="${cls('text')}" align="${ctx.start}" style="padding: 20px 24px 0; text-align: ${ctx.start}; color: ${palette.text}; ${font(16, 24)}">${header}</td></tr>${body}${footerBlock(ctx, document.footer)}</table><!--[if mso]></td></tr></table><![endif]-->`;

  const preheader = clean(document.preheader)
    ? `<div data-scope="email" data-part="preheader" style="display: none; max-height: 0; max-width: 0; overflow: hidden; opacity: 0; mso-hide: all;">${escapeEmailHtml(document.preheader)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>`
    : '';

  const page = `<table role="presentation" class="${cls('page')}" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${palette.page}" dir="${dir}" style="width: 100%; background-color: ${palette.page};"><tr><td align="center" style="padding: 24px 12px;">${card}</td></tr></table>`;

  if (options.fragment) return `${preheader}${page}`;

  const dark = emailPalette('dark', options.darkPalette);
  const title = escapeEmailHtml(document.subject) || escapeEmailHtml(document.title);
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
${darkStyles(dark)}
</style>
</head>
<body class="${cls('page')}" style="margin: 0; padding: 0; width: 100%; background-color: ${palette.page}; -webkit-text-size-adjust: 100%;">
${preheader}${page}
</body>
</html>
`;
}

/* ---------------------------------------------------------- plain-text part */

/** Scripts written without spaces between words, which may break between any two characters. */
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const ADDRESS = /^[a-z][a-z\d+.-]*:/i;

/** A line's length in graphemes, as a reader counts it. */
const width = (text: string) => graphemes(text).length;

/**
 * Wraps text at `length` graphemes, never breaking a word or an address.
 * Japanese, Chinese and Korean runs have no spaces to break at, so a run too
 * long for the line is broken between characters.
 */
export function wrapEmailText(text: string, length = DEFAULT_LINE, indent = ''): string {
  const words = clean(text).split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const joined = line ? `${line} ${word}` : word;
    if (width(indent + joined) <= length) {
      line = joined;
      continue;
    }
    if (WIDE.test(word) && !ADDRESS.test(word)) {
      let rest = graphemes(word);
      let current = line ? `${line} ` : '';
      while (rest.length) {
        const room = length - width(indent + current);
        if (room <= 0 && current !== '') {
          lines.push(indent + current.trimEnd());
          current = '';
          continue;
        }
        const take = Math.max(1, room);
        current += rest.slice(0, take).join('');
        rest = rest.slice(take);
        if (rest.length) {
          lines.push(indent + current);
          current = '';
        }
      }
      line = current;
      continue;
    }
    if (line) lines.push(indent + line);
    line = word;
  }
  if (line) lines.push(indent + line);
  return lines.join('\n');
}

/**
 * The plain-text part, from the same document. Changes are words ("up
 * 12.4%"), links put their address on a line of its own, and unsafe
 * addresses are left out.
 */
export function renderEmailText(document: EmailDocument, options: EmailRenderOptions = {}): string {
  const strings: EmailStrings = { ...EMAIL_STRINGS, ...options.strings };
  const locale = normalizeLocale(document.lang);
  const length = clampNumber(options.lineLength, 40, 200, DEFAULT_LINE);
  const wrap = (text: string, indent = '') => wrapEmailText(text, length, indent);
  const linkLine = (label: string, href: string | undefined, indent = '') => {
    const url = safeEmailHref(href);
    if (!url) return wrap(label, indent);
    const words = clean(fill(strings.link, { label: clean(label), url: '\u0000' }));
    const [before = '', after = ''] = words.split('\u0000');
    // The address goes on its own line whenever the whole line would be too long.
    const whole = `${indent}${before}${url}${after}`;
    return whole.length <= length
      ? whole
      : `${wrap(before.trimEnd(), indent)}\n${indent}${url}${after.trim() ? `\n${wrap(after, indent)}` : ''}`;
  };
  const changeWords = (value: EmailChange | undefined) =>
    value && clean(value.text) ? emailChangeText(value, strings) : '';
  const upper = (text: string) => wrap(clean(text).toLocaleUpperCase(locale));
  /** A bullet: "- " on the first line, its continuation indented to match, all within the length. */
  const bullet = (text: string) => wrap(text, '  ').replace(/^ {2}/, '- ');

  const parts: string[] = [];
  const head = [clean(document.brand), clean(document.title), clean(document.subtitle)]
    .filter(Boolean)
    .map((line) => wrap(line));
  parts.push(head.join('\n'));

  for (const block of document.blocks ?? []) {
    switch (block?.type) {
      case 'stats': {
        const items = (block.items ?? []).filter((item) => clean(item.label) || clean(item.value));
        if (!items.length) break;
        const lines = items.map((item) => {
          const delta = changeWords(item.change);
          const text = `${clean(item.label)} ${clean(item.value)}${delta ? ` ${delta}` : ''}`;
          const url = safeEmailHref(item.href);
          return url ? `${wrap(text)}\n${url}` : wrap(text);
        });
        parts.push([upper(block.heading || strings.statsHeading), ...lines].join('\n'));
        break;
      }
      case 'summary': {
        if (!clean(block.text)) break;
        const lines: string[] = [];
        if (clean(block.heading)) lines.push(upper(block.heading!));
        lines.push(wrap(`${block.ai ? `[${clean(strings.ai)}] ` : ''}${clean(block.text)}`));
        if (clean(block.note)) lines.push(wrap(block.note!));
        if (block.link && clean(block.link.label))
          lines.push(linkLine(block.link.label, block.link.href));
        parts.push(lines.join('\n'));
        break;
      }
      case 'notice': {
        if (!clean(block.text)) break;
        parts.push(
          wrap(`${clean(block.title) ? `${clean(block.title)} ` : ''}${clean(block.text)}`),
        );
        break;
      }
      case 'rows': {
        const rows = (block.rows ?? []).filter((row) => clean(row.label));
        if (!rows.length || !clean(block.heading)) break;
        const title = wrap(
          `${clean(block.heading).toLocaleUpperCase(locale)}${clean(block.source) ? ` (${clean(block.source)})` : ''}`,
        );
        const lines = rows.map((row) => {
          const delta = changeWords(row.change);
          const text = `${clean(row.label)}: ${clean(row.value)}${delta ? `, ${delta}` : ''}`;
          const url = safeEmailHref(row.href);
          return `${bullet(text)}${url ? `\n  ${url}` : ''}`;
        });
        parts.push([title, ...lines].join('\n'));
        break;
      }
      case 'paragraph':
        if (clean(block.text)) parts.push(wrap(block.text));
        break;
      case 'button':
        if (safeEmailHref(block.href) && clean(block.label)) {
          parts.push(linkLine(block.label, block.href));
        }
        break;
      default:
        break;
    }
  }

  const footer = document.footer;
  if (footer) {
    const lines = [
      clean(footer.reason) ? wrap(footer.reason!) : '',
      ...(footer.links ?? [])
        .filter((item) => clean(item.label))
        .map((item) => linkLine(item.label, item.href)),
      clean(footer.sender) ? wrap(footer.sender!) : '',
    ].filter(Boolean);
    if (lines.length) parts.push(['--', ...lines].join('\n'));
  }

  return `${parts.filter(Boolean).join('\n\n')}\n`;
}

/* ---------------------------------------------------------------- headers */

/** An address safe inside a header's angle brackets: no line breaks, spaces, `<`, `>` or `,`. */
const headerSafe = (url: string) => !/[\s<>,]/.test(url);

/**
 * The List-Unsubscribe headers (RFC 2369, RFC 8058), so mail apps show their
 * own unsubscribe button. One-click needs an `https:` address, which must
 * unsubscribe on a POST with no further step; a `mailto:` is added as a
 * fallback. Unusable addresses are left out, and with none the result is empty.
 */
export function emailUnsubscribeHeaders(
  url?: string | null,
  mailto?: string | null,
): EmailUnsubscribeHeaders {
  const https = typeof url === 'string' && /^https:\/\/[^/]/i.test(url.trim()) ? url.trim() : '';
  const mail = typeof mailto === 'string' && /^mailto:/i.test(mailto.trim()) ? mailto.trim() : '';
  const targets = [https, mail].filter((target) => target && headerSafe(target));
  if (!targets.length) return {};
  const headers: EmailUnsubscribeHeaders = {
    'List-Unsubscribe': targets.map((target) => `<${target}>`).join(', '),
  };
  if (https && headerSafe(https)) headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  return headers;
}
