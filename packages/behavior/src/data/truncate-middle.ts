/**
 * TruncateMiddle (#182, G38, D-083): where a long path or title is cut so its
 * folder and its slug both stay readable.
 *
 * The component renders the value as two spans, `start` and `end`, whose text
 * joined is the whole value: the CSS ellipsizes `start` and keeps `end`, so
 * the cut moves with the column's width and the accessible name is the whole
 * value, once. `truncateMiddleParts` decides where `end` begins.
 * `truncateMiddle` is the fixed-length cut for places without layout: a
 * server-rendered email, a CSV, a title attribute.
 *
 * Both cut on whole graphemes (an emoji or a combining pair is never split).
 */

import { collectGraphemes } from 'unicode-segmenter/grapheme';

/** How a value reads: a path or URL (left to right, cut toward its last segment) or text. */
export type TruncateMiddleKind = 'path' | 'text';

/** How many characters `end` keeps by default. */
export const TRUNCATE_MIDDLE_END = 16;

/** The ellipsis `truncateMiddle` puts in the cut. Translate it if the locale uses another. */
export const TRUNCATE_MIDDLE_ELLIPSIS = '…';

export interface TruncateMiddleOptions {
  /** Path (the default) or text. */
  kind?: TruncateMiddleKind;
  /** The most characters `end` keeps. @defaultValue TRUNCATE_MIDDLE_END */
  end?: number;
}

type GraphemeSegmenter = { segment(input: string): Iterable<{ segment: string }> };

let segmenter: GraphemeSegmenter | null | undefined;

/** The value's graphemes, through Intl.Segmenter where there is one. */
export function graphemes(value: string): string[] {
  if (segmenter === undefined) {
    const Segmenter = (
      Intl as unknown as {
        Segmenter?: new (locale?: string, options?: { granularity: string }) => GraphemeSegmenter;
      }
    ).Segmenter;
    segmenter = Segmenter ? new Segmenter(undefined, { granularity: 'grapheme' }) : null;
  }
  if (!segmenter) return collectGraphemes(value);
  return Array.from(segmenter.segment(value), (part) => part.segment);
}

const limit = (value: number | undefined, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback;

/**
 * Splits `value` into the `start` the CSS cuts and the `end` it keeps.
 * `start + end` is always `value`.
 *
 * - A path keeps its last segment, with its slash, when that fits in `end`
 *   characters (`/blog/` + `/privacy`), else its last `end` characters.
 * - Text keeps its last `end` characters, starting at a word when a space
 *   falls inside them.
 * - A value no longer than `end` is all `start`, so nothing is kept back.
 */
export function truncateMiddleParts(
  value: string,
  options: TruncateMiddleOptions = {},
): { start: string; end: string } {
  const text = String(value ?? '');
  const max = limit(options.end, TRUNCATE_MIDDLE_END);
  const chars = graphemes(text);
  if (chars.length <= max) return { start: text, end: '' };
  let cut = chars.length - max;
  if ((options.kind ?? 'path') === 'path') {
    // Drop a trailing slash's effect: `/docs/` keeps `/docs/`, not `/`.
    const body =
      chars.length > 1 && chars[chars.length - 1] === '/' ? chars.length - 1 : chars.length;
    let slash = -1;
    for (let i = body - 1; i > 0; i -= 1) {
      if (chars[i] === '/') {
        slash = i;
        break;
      }
    }
    if (slash > 0 && chars.length - slash <= max) cut = slash;
  } else {
    for (let i = cut; i < chars.length - 1; i += 1) {
      if (/\s/.test(chars[i]!)) {
        cut = i + 1;
        break;
      }
    }
  }
  return { start: chars.slice(0, cut).join(''), end: chars.slice(cut).join('') };
}

/**
 * `value` cut to at most `max` characters, the ellipsis in the middle: the
 * kept end follows `truncateMiddleParts`, up to half the room, and the start
 * fills the rest. `truncated` says whether anything was cut, so the full
 * value can go in a title or a tooltip.
 */
export function truncateMiddle(
  value: string,
  max: number,
  options: TruncateMiddleOptions & { ellipsis?: string } = {},
): { text: string; truncated: boolean } {
  const text = String(value ?? '');
  const room = limit(max, 1);
  const chars = graphemes(text);
  if (chars.length <= room) return { text, truncated: false };
  const ellipsis = options.ellipsis ?? TRUNCATE_MIDDLE_ELLIPSIS;
  const marks = graphemes(ellipsis);
  // No room for any text beside the ellipsis: as much of the ellipsis as fits.
  if (room <= marks.length) return { text: marks.slice(0, room).join(''), truncated: true };
  const budget = room - marks.length;
  const endRoom = Math.min(limit(options.end, TRUNCATE_MIDDLE_END), Math.floor(budget / 2));
  if (endRoom < 1)
    return { text: `${chars.slice(0, budget).join('')}${ellipsis}`, truncated: true };
  const tail = graphemes(truncateMiddleParts(text, { ...options, end: endRoom }).end);
  const head = chars.slice(0, budget - tail.length);
  return { text: `${head.join('')}${ellipsis}${tail.join('')}`, truncated: true };
}
