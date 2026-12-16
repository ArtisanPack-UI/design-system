/**
 * TruncateMiddle's cut (#182, D-083): where `end` begins for paths and text,
 * that the two parts always rejoin into the value, graphemes kept whole, and
 * the fixed-length cut for places without layout.
 */
import {
  graphemes,
  TRUNCATE_MIDDLE_END,
  truncateMiddle,
  truncateMiddleParts,
} from '../src/data/truncate-middle';

describe('truncateMiddleParts', () => {
  it('keeps a path whole as start when it is no longer than end', () => {
    expect(truncateMiddleParts('/pricing')).toEqual({ start: '/pricing', end: '' });
    expect(truncateMiddleParts('')).toEqual({ start: '', end: '' });
  });

  it('keeps the last segment of a path, with its slash, when it fits', () => {
    expect(truncateMiddleParts('/blog/2026/11/privacy-first')).toEqual({
      start: '/blog/2026/11',
      end: '/privacy-first',
    });
    // A trailing slash belongs to the last segment.
    expect(truncateMiddleParts('/docs/getting-started/install/')).toEqual({
      start: '/docs/getting-started',
      end: '/install/',
    });
  });

  it('keeps the last characters of a slug longer than end', () => {
    const { start, end } = truncateMiddleParts('/blog/cookieless-tracking-explained');
    expect(end).toBe('racking-explained'.slice(-TRUNCATE_MIDDLE_END));
    expect(start + end).toBe('/blog/cookieless-tracking-explained');
  });

  it('starts the end of text at a word', () => {
    const value = 'How we measure engaged time without cookies';
    const { start, end } = truncateMiddleParts(value, { kind: 'text' });
    expect(end).toBe('without cookies');
    expect(start + end).toBe(value);
  });

  it('honors end and ignores a nonsense one', () => {
    expect(truncateMiddleParts('/a/b/c/d/e/f/g', { end: 4 })).toEqual({
      start: '/a/b/c/d/e/f',
      end: '/g',
    });
    expect(truncateMiddleParts('/abcdefghijklmnopqrstuvwxyz', { end: -3 }).end).toHaveLength(
      TRUNCATE_MIDDLE_END,
    );
  });

  it('never splits a grapheme, and always rejoins into the value', () => {
    const value = '/photos/👩‍👩‍👧‍👦-family-é-trip-to-the-sea';
    const { start, end } = truncateMiddleParts(value, { end: 5 });
    expect(start + end).toBe(value);
    expect(graphemes(end)).toHaveLength(5);
    for (const sample of [
      '',
      'x',
      '/'.repeat(40),
      'a b c d e f g h i j k l m n o p q r s t u v w',
    ]) {
      for (const kind of ['path', 'text'] as const) {
        const parts = truncateMiddleParts(sample, { kind, end: 3 });
        expect(parts.start + parts.end).toBe(sample);
      }
    }
  });
});

describe('truncateMiddle', () => {
  it('leaves a value that fits', () => {
    expect(truncateMiddle('/pricing', 20)).toEqual({ text: '/pricing', truncated: false });
  });

  it('cuts in the middle within max, keeping the slug', () => {
    const { text, truncated } = truncateMiddle('/blog/2026/11/how-we-measure/privacy', 24);
    expect(truncated).toBe(true);
    expect(graphemes(text).length).toBeLessThanOrEqual(24);
    expect(text.endsWith('/privacy')).toBe(true);
    expect(text.startsWith('/blog/')).toBe(true);
    expect(text).toContain('…');
  });

  it('works with a tiny max and a custom ellipsis', () => {
    expect(truncateMiddle('/abcdefgh', 2)).toEqual({ text: '/…', truncated: true });
    expect(truncateMiddle('abcdefghij', 6, { ellipsis: '...', kind: 'text' })).toEqual({
      text: 'ab...j',
      truncated: true,
    });
  });
});

describe('truncateMiddle with very little room', () => {
  it.each([1, 2, 3])('never returns more than %i graphemes', (max) => {
    for (const value of ['abcdef', '/a/b/c/d']) {
      const result = truncateMiddle(value, max);
      expect(Array.from(result.text).length).toBeLessThanOrEqual(max);
      expect(result.truncated).toBe(true);
    }
  });

  it('gives just the ellipsis at max 1, and cuts a longer ellipsis to fit', () => {
    expect(truncateMiddle('abcdef', 1).text).toBe('…');
    expect(truncateMiddle('abcdef', 2, { ellipsis: '...' }).text).toBe('..');
  });
});
