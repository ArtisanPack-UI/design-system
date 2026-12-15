/**
 * LockedField's reason line (#181, D-082): "Fixed in config/analytics.php
 * (analytics.tenancy.resolver), so it can't be changed here." The sentence
 * is one translatable string with `{file}` and `{source}` placeholders, so
 * translators can reorder it; this splits it into text and code segments,
 * the code parts shown in a code font and left to right in every stack.
 * Values are text: a stack renders each segment as a text node or a code
 * element's text, never as HTML.
 */

/** The text LockedField shows. Translate it: each stack defaults these through its own catalogue. */
export const LOCKED_FIELD_STRINGS = {
  /** The badge in the box. */
  badge: 'Set in config',
  /** The reason with a config key only. */
  reason: "Fixed by {source}, so it can't be changed here.",
  /** The reason with the file and the key. */
  reasonWithFile: "Fixed in {file} ({source}), so it can't be changed here.",
} as const;

export type LockedFieldStrings = { [K in keyof typeof LOCKED_FIELD_STRINGS]: string };

/** One piece of the reason: plain text, or a file or config key shown as code. */
export type LockedFieldSegment =
  { kind: 'text'; text: string } | { kind: 'code'; text: string; part: 'file' | 'source' };

export interface LockedFieldReasonOptions {
  /** The config key that fixes the value, such as `analytics.tenancy.resolver`. */
  source?: string | null;
  /** The file the key lives in, such as `config/analytics.php`. */
  file?: string | null;
  /** Overrides for `LOCKED_FIELD_STRINGS`. */
  strings?: Partial<LockedFieldStrings>;
}

const PLACEHOLDER = /\{(file|source)\}/g;

/**
 * The reason line as segments. With a `file`, `reasonWithFile` is used, else
 * `reason`. A placeholder with no value is left out with nothing in its place;
 * without a source there is no reason line at all (an empty array).
 */
export function lockedFieldReason(options: LockedFieldReasonOptions = {}): LockedFieldSegment[] {
  const source = typeof options.source === 'string' ? options.source.trim() : '';
  if (!source) return [];
  const file = typeof options.file === 'string' ? options.file.trim() : '';
  const strings = { ...LOCKED_FIELD_STRINGS, ...options.strings };
  const template = String(file ? strings.reasonWithFile : strings.reason);
  const values = { file, source };
  const segments: LockedFieldSegment[] = [];
  let last = 0;
  for (const match of template.matchAll(PLACEHOLDER)) {
    const at = match.index ?? 0;
    if (at > last) segments.push({ kind: 'text', text: template.slice(last, at) });
    const part = match[1] as 'file' | 'source';
    if (values[part]) segments.push({ kind: 'code', text: values[part], part });
    last = at + match[0].length;
  }
  if (last < template.length) segments.push({ kind: 'text', text: template.slice(last) });
  return segments;
}

/** The reason as one plain string, for a title or a test. */
export function lockedFieldReasonText(options: LockedFieldReasonOptions = {}): string {
  return lockedFieldReason(options)
    .map((segment) => segment.text)
    .join('');
}
