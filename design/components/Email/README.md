# Email

A report or notification email built from blocks and rendered twice from the same data: an HTML part written for email clients and a plain-text part. Analytics' weekly digest is the reference; forms and ecommerce-analytics send theirs the same way.

Email clients are not browsers. The HTML part is a table layout with every style inline, in fixed hex colours from the tokens' email palette (`@artisanpack-ui/tokens/email`), so nothing depends on a custom property, a class or a web font to read well. `renderEmailHtml` and `renderEmailText` (`@artisanpack-ui/behavior`) write both parts; Livewire UI Components ports them to PHP for Blade mail views, and React and Vue call them on the server.

## Anatomy

Root `.apui-email`: the card, a presentation table. Parts carry `data-scope="email" data-part="<part>"`: preheader, header, stats, stat, summary, notice, section, row, button and footer.

```
(hidden preheader: "Sessions up 12.4%, mostly from organic search.")
┌──────────────────────────────────────────────────────────────┐
│ ArtisanPack Analytics                                        │  header: brand
│ Weekly digest · acme.com                                     │          title (h1)
│ 7–13 Dec 2026 · compared with 30 Nov – 6 Dec                 │          subtitle
│                                                              │
│ Sessions    Page views   Conversions   Engaged-session rate  │  stats: four stat cells
│ 6,240       13,480       312           59.1%                 │  (two across at 360px)
│ ▲ +12.4%    ▲ +9.1%      ▲ +18.2%      ▲ +0.8 pp             │
│                                                              │
│ (✦ AI) Sessions rose 12.4% on the week before, …             │  summary
│ Written by AI from this report's totals. See the figures     │
│ ▌Bots included. These numbers count 2,410 bot sessions.      │  notice
│ Top movers                                                   │  section: heading (h2)
│ ──────────────────────────────────────────────────────────── │
│ Organic search                              +410 sessions    │  row
│ ┌───────────────────────────┐                                │
│ │ Open Overview for 7–13 Dec │                               │  button
│ └───────────────────────────┘                                │
│ ──────────────────────────────────────────────────────────── │
│ You get this because you subscribed …                        │  footer
│ Manage digests · Unsubscribe                                 │
│ Sent by ArtisanPack Analytics on acme.com for Acme Inc.      │
└──────────────────────────────────────────────────────────────┘
```

## Props

| Prop | Values | Default |
|---|---|---|
| `title` | text, required | — |
| `subject` | text: the document's title | title |
| `preheader` | text | — |
| `brand` | text | — |
| `subtitle` | text | — |
| `blocks` | array of blocks, required (below) | — |
| `footer` | `{ reason, links: [{ label, href }], sender }` | — |
| `lang` | language code | en |
| `dir` | ltr · rtl | ltr |
| `theme` | light · dark: the palette written inline | light |
| `palette`, `darkPalette` | hex overrides per role | — |
| `width` | 320 to 800 (px) | 600 |
| `strings` | overrides for `EMAIL_STRINGS` | — |

| Block | Shape |
|---|---|
| stats | `{ items: [{ label, value, href, change }], heading }` |
| summary | `{ text, heading, ai, note, link: { label, href } }` |
| notice | `{ tone: info \| warning, title, text }` |
| rows | `{ heading, source, rows: [{ label, value, href, change }] }` |
| paragraph | `{ text, muted }` |
| button | `{ label, href }` |

A change is `{ direction: up | down | flat, text: '+12.4%', sentiment }`; sentiment defaults to positive for up and negative for down, and a rise that's bad news passes `negative`. A block with nothing to show is left out, and so is a button without a usable address.

## Look

All colours are the palette's fixed hex values. Light is written inline; dark clients switch through the `<style>` block.

| Part | Light · dark |
|---|---|
| page | `surface.page`: #f0f4f7 · #101418 |
| card (root) | `surface.raised` on a 1px `border.muted` edge, radius 8px: #ffffff · #23272b |
| brand, subtitle, notes, footer | `text.muted`, 13px (12px in the footer) |
| title | `text.default`, 22/28 semibold |
| stat | label 12px muted; value 24/30 semibold, a link in `color.primary-text`; change 13px in `color.success-text` or `color.error-text` |
| summary | 16/24; the AI badge is `color.secondary-soft` with its soft foreground, 12px semibold, fully rounded |
| notice | the tone's soft fill and soft foreground, a 4px edge in the tone's border colour on the start side, radius 6px |
| section | heading 16/22 semibold with a 12px muted source; rows 14/20 with a `border.muted` rule above each; value semibold at the end |
| button | `color.primary` with `color.primary-foreground`, 14px semibold, 10px × 18px padding, radius 6px |

Type is the brand face, then system faces: `Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`. No web font is loaded.

## Layout

- **600px at most, fluid under it.** The card is `width: 100%; max-width: 600px`, with a 600px ghost table for Outlook for Windows.
- **Headline numbers wrap without media queries.** Each is an inline block 144px wide at most (a quarter of the card less its padding): four across at 600px, two across at 360px. Gmail's apps ignore media queries, so nothing depends on one. Outlook gets ghost table cells, four to a row.
- **Rows** keep the label at the start and the value and change at the end, on one line; a long label wraps.
- **RTL.** `dir` and `lang` go on the document and the card. Alignment, the notice's edge and the button follow the direction; labels and values are `dir="auto"` and each change is `dir="ltr"`, so figures and paths read the right way round.

## Dark clients

- `<meta name="color-scheme" content="light dark">` and `supported-color-schemes` say the email handles both.
- Clients that honour `prefers-color-scheme` (Apple Mail, iOS Mail, Outlook for Mac) switch to the dark palette through `!important` rules on the `apui-email-*` role classes. Outlook.com gets the same rules under `[data-ogsc]` (text and edges) and `[data-ogsb]` (fills).
- Clients that invert colours themselves (Gmail's apps) get the light palette, which their inversion keeps readable.
- `theme: 'dark'` writes the dark palette inline instead, for previews and tests.

## The button

A padded link inside a table cell with the button colour as `bgcolor`, so the whole area is clickable and the colour survives clients that strip backgrounds from links. Outlook for Windows, which ignores padding on links, gets a VML round rectangle with the same colour, text and link.

## The plain-text part

`renderEmailText` writes the same content as text, for clients that don't show HTML and readers who prefer it:

- the brand, title and subtitle, then each block separated by a blank line;
- headings in capitals ("TOP MOVERS"), with the source in brackets;
- rows as `- label: value, up 8%` bullets; changes in words, never arrows;
- each link as "label: address", the address on its own line when the line would be too long; unsafe addresses are left out;
- lines wrapped at 72 characters, never inside an address;
- `--` before the footer.

## Headers

`emailUnsubscribeHeaders(url, mailto)` returns `List-Unsubscribe` and, for an `https:` address, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, so mail apps show their own unsubscribe button (RFC 2369, RFC 8058). The address must unsubscribe on a POST with no further step.

## Accessibility

- Layout tables are `role="presentation"`; the title is an `h1` and each section heading an `h2`.
- `lang` and `dir` are set, so screen readers use the right voice and order.
- Text keeps 4.5:1 on the card and the page in both palettes, and the button's text on the button; the tokens' tests check it.
- A change is never colour or an arrow alone: the arrow is `aria-hidden` beside the signed figure, and the plain-text part says "up" and "down".
- Links are underlined; every number links to the report it comes from.
- Nothing depends on an image: the brand is text.
- The preheader is hidden in every client.

## Security

Every value is escaped, so report data or a name can't add markup. Only `http:`, `https:` and `mailto:` addresses are linked; anything else (`javascript:`, `data:`, an address with spaces) is shown as plain text, and a button without a usable address isn't rendered. Palette overrides must be hex colours.

## Strings

`EMAIL_STRINGS` holds the words the renderer adds: `up` ("up {value}"), `down`, `flat`, the AI badge, the plain-text heading for headline numbers and the link line ("{label}: {url}"). Pass `strings` to translate them. Everything else is content the app passes already translated.

## Do

- Say why the recipient gets it and give one-click unsubscribe, in the footer and in the headers.
- Link every number to the report it comes from, with its range and filters.
- Keep the preheader to one sentence that says what's inside.
- Send both parts, from the same document.

## Don't

- Don't put a figure, the brand or anything essential in an image.
- Don't load a web font or rely on a media query for the layout.
- Don't mention your own failures to recipients: a digest with no data says so plainly, and a recipient who lost access gets nothing.
