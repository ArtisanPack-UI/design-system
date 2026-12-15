/**
 * LockedField's reason line (#181, D-082): one translatable sentence split
 * into text and code segments, so every stack renders the file and config
 * key the same way and never as HTML.
 */
import {
  LOCKED_FIELD_STRINGS,
  lockedFieldReason,
  lockedFieldReasonText,
} from '../src/data/locked-field';

describe('lockedFieldReason', () => {
  it('names the file and the key, each as code', () => {
    expect(
      lockedFieldReason({ source: 'analytics.tenancy.resolver', file: 'config/analytics.php' }),
    ).toEqual([
      { kind: 'text', text: 'Fixed in ' },
      { kind: 'code', text: 'config/analytics.php', part: 'file' },
      { kind: 'text', text: ' (' },
      { kind: 'code', text: 'analytics.tenancy.resolver', part: 'source' },
      { kind: 'text', text: "), so it can't be changed here." },
    ]);
  });

  it('uses the shorter sentence without a file', () => {
    expect(lockedFieldReasonText({ source: 'analytics.retention.events' })).toBe(
      "Fixed by analytics.retention.events, so it can't be changed here.",
    );
  });

  it('follows a translation that reorders the placeholders', () => {
    const segments = lockedFieldReason({
      source: 'analytics.tenancy.resolver',
      file: 'config/analytics.php',
      strings: { reasonWithFile: '{source} ist in {file} festgelegt.' },
    });
    expect(segments.map((s) => s.kind)).toEqual(['code', 'text', 'code', 'text']);
    expect(segments[0]).toMatchObject({ part: 'source' });
    expect(segments[2]).toMatchObject({ part: 'file' });
  });

  it('has no reason line without a source, and trims the values', () => {
    expect(lockedFieldReason({})).toEqual([]);
    expect(lockedFieldReason({ source: '   ', file: 'config/app.php' })).toEqual([]);
    expect(lockedFieldReasonText({ source: ' app.timezone ', file: ' ' })).toBe(
      "Fixed by app.timezone, so it can't be changed here.",
    );
  });

  it('keeps markup in a value as text', () => {
    const segments = lockedFieldReason({ source: '<img src=x onerror=alert(1)>' });
    expect(segments).toContainEqual({
      kind: 'code',
      text: '<img src=x onerror=alert(1)>',
      part: 'source',
    });
  });

  it('drops a placeholder the template names but has no value for', () => {
    expect(
      lockedFieldReasonText({
        source: 'app.timezone',
        strings: { reason: '{file}Set by {source}.' },
      }),
    ).toBe('Set by app.timezone.');
    expect(LOCKED_FIELD_STRINGS.badge).toBe('Set in config');
  });
});
