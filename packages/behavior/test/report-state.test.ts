/**
 * GlobalBar's URL-state contract (#176, D-074): parse and serialise, the
 * fallbacks, filter escaping, the dates a range and its comparison cover,
 * click-to-filter, the dimension registry, the announcement text and the
 * history entry.
 */
import {
  addReportFilter,
  clearReportFilters,
  comparisonRange,
  describeReportFilter,
  groupReportDimensions,
  isReportDate,
  mergeReportDimensions,
  parseReportState,
  pushReportState,
  removeReportFilter,
  REPORT_MAX_FILTERS,
  REPORT_MAX_PARAMS,
  REPORT_MAX_VALUE_LENGTH,
  REPORT_MAX_VALUES,
  reportChangeAnnouncement,
  reportRangeLength,
  reportToday,
  resolveReportRange,
  serializeReportState,
  toggleReportFilter,
  truncateReportValue,
  type ReportDimension,
  type ReportState,
} from '../src/data/report-state';

const CANVAS =
  'site=acme-com&range=28d&tz=America%2FChicago&cmp=previous&f=country:is:US&f=device:is:mobile&view.trend=chart';

const dimensions: ReportDimension[] = [
  {
    key: 'country',
    label: 'Country',
    group: 'Audience',
    values: [
      { value: 'US', label: 'United States' },
      { value: 'DE', label: 'Germany' },
    ],
  },
  { key: 'device', label: 'Device', group: 'Audience' },
  { key: 'page', label: 'Page', group: 'Content', type: 'url' },
  { key: 'source', label: 'Source', group: 'Traffic' },
  {
    key: 'goal',
    label: 'Goal',
    operators: ['completed'],
    operatorLabels: { completed: 'completed' },
  },
];

describe('parseReportState and serializeReportState', () => {
  it('reads the canvas URL and writes it back unchanged', () => {
    const state = parseReportState(`?${CANVAS}`);
    expect(state).toEqual({
      site: 'acme-com',
      range: { preset: '28d' },
      timeZone: 'America/Chicago',
      comparison: 'previous',
      filters: [
        { dimension: 'country', operator: 'is', values: ['US'] },
        { dimension: 'device', operator: 'is', values: ['mobile'] },
      ],
      view: { trend: 'chart' },
      params: [],
    });
    expect(serializeReportState(state)).toBe(CANVAS);
  });

  it('reads a full URL and ignores its hash', () => {
    const state = parseReportState(new URL(`https://acme.com/admin/analytics?${CANVAS}#top`));
    expect(state.view).toEqual({ trend: 'chart' });
    expect(parseReportState(`/overview?range=7d#cmp=off`).comparison).toBe('previous');
  });

  it('falls back to 28 days compared with the previous period, or the defaults given', () => {
    expect(parseReportState('')).toMatchObject({
      site: null,
      range: { preset: '28d' },
      timeZone: null,
      comparison: 'previous',
      filters: [],
    });
    expect(
      parseReportState('range=decade&cmp=sometime', {
        defaultRange: { preset: '7d' },
        defaultComparison: 'off',
      }),
    ).toMatchObject({ range: { preset: '7d' }, comparison: 'off' });
  });

  it('reads custom ranges and comparisons, swaps dates in the wrong order and rejects impossible ones', () => {
    const state = parseReportState(
      'from=2026-12-14&to=2026-11-17&cmp_from=2026-10-20&cmp_to=2026-11-16',
    );
    expect(state.range).toEqual({ from: '2026-11-17', to: '2026-12-14' });
    expect(state.comparison).toEqual({ from: '2026-10-20', to: '2026-11-16' });
    expect(serializeReportState(state)).toBe(
      'from=2026-11-17&to=2026-12-14&cmp_from=2026-10-20&cmp_to=2026-11-16',
    );
    expect(parseReportState('range=custom&from=2026-02-30&to=2026-03-02').range).toEqual({
      preset: '28d',
    });
    expect(parseReportState('from=2026-02-01').range).toEqual({ preset: '28d' });
    // A preset wins over stray dates.
    expect(parseReportState('range=7d&from=2026-01-01&to=2026-01-31').range).toEqual({
      preset: '7d',
    });
  });

  it('keeps the first site, range, time zone and comparison', () => {
    expect(parseReportState('site=a&site=b&range=7d&range=90d&tz=UTC&tz=Asia/Tokyo')).toMatchObject(
      {
        site: 'a',
        range: { preset: '7d' },
        timeZone: 'UTC',
      },
    );
  });

  it('keeps several values, in order, and round-trips values holding the separators', () => {
    const state = parseReportState(
      'f=country:is:US,DE&f=page:contains:%2Fdocs%3Av2&f=city:is:Washington%2C%20D.C.',
    );
    expect(state.filters).toEqual([
      { dimension: 'country', operator: 'is', values: ['US', 'DE'] },
      { dimension: 'page', operator: 'contains', values: ['/docs:v2'] },
      { dimension: 'city', operator: 'is', values: ['Washington, D.C.'] },
    ]);
    const written = serializeReportState(state);
    expect(written).toContain('f=country:is:US,DE');
    expect(written).toContain('f=page:contains:%2Fdocs%3Av2');
    expect(parseReportState(written).filters).toEqual(state.filters);
  });

  it('reads + as a space, as a form submits it', () => {
    expect(parseReportState('f=source:is:google+ads').filters[0]!.values).toEqual(['google ads']);
  });

  it('drops malformed filters and skips empty values', () => {
    const state = parseReportState(
      'f=country&f=country:is&f=country:is:&f=a:b:c:d&f=coun%20try:is:US&f=device:is%3F:x&f=country:is:US,,DE&f=bad:is:%E0%A4%A',
    );
    expect(state.filters).toEqual([{ dimension: 'country', operator: 'is', values: ['US', 'DE'] }]);
  });

  it('drops filters the registry does not allow, and keeps all well-formed ones without a registry', () => {
    const query =
      'f=country:is:US&f=planet:is:Mars&f=goal:completed:Signup&f=goal:is:Signup&f=country:matches:U.*';
    expect(parseReportState(query, { dimensions }).filters).toEqual([
      { dimension: 'country', operator: 'is', values: ['US'] },
      { dimension: 'goal', operator: 'completed', values: ['Signup'] },
    ]);
    expect(parseReportState(query).filters).toHaveLength(5);
  });

  it('preserves every other parameter in order, and writes it after its own', () => {
    const state = parseReportState('bots=include&range=7d&utm=x%26y&flag&view.pages=table');
    expect(state.params).toEqual([
      ['bots', 'include'],
      ['utm', 'x&y'],
      ['flag', ''],
    ]);
    expect(serializeReportState(state)).toBe(
      'range=7d&cmp=previous&view.pages=table&bots=include&utm=x%26y&flag=',
    );
  });

  it('leaves out an empty filter and a null site or time zone', () => {
    const state: ReportState = {
      site: null,
      range: { preset: 'today' },
      timeZone: null,
      comparison: 'off',
      filters: [{ dimension: 'country', operator: 'is', values: [] }],
      view: {},
      params: [],
    };
    expect(serializeReportState(state)).toBe('range=today&cmp=off');
  });
});

describe('dates', () => {
  it('knows real calendar dates', () => {
    expect(isReportDate('2028-02-29')).toBe(true);
    expect(isReportDate('2026-02-29')).toBe(false);
    expect(isReportDate('2026-13-01')).toBe(false);
    expect(isReportDate('26-1-1')).toBe(false);
  });

  it('resolves presets from today, both ends included', () => {
    const today = '2026-12-14';
    expect(resolveReportRange({ preset: 'today' }, today)).toEqual({ from: today, to: today });
    expect(resolveReportRange({ preset: '7d' }, today)).toEqual({ from: '2026-12-08', to: today });
    expect(resolveReportRange({ preset: '28d' }, today)).toEqual({ from: '2026-11-17', to: today });
    expect(resolveReportRange({ preset: '90d' }, today)).toEqual({ from: '2026-09-16', to: today });
    expect(resolveReportRange({ preset: 'month' }, today)).toEqual({
      from: '2026-12-01',
      to: today,
    });
    expect(reportRangeLength(resolveReportRange({ preset: '90d' }, today))).toBe(90);
  });

  it('compares with the previous period of the same length, or the same dates last year', () => {
    const range = { from: '2026-11-17', to: '2026-12-14' };
    expect(comparisonRange(range, 'previous')).toEqual({ from: '2026-10-20', to: '2026-11-16' });
    expect(comparisonRange(range, 'year')).toEqual({ from: '2025-11-17', to: '2025-12-14' });
    expect(comparisonRange(range, 'off')).toBeNull();
    // A range given end first is ordered before its comparison is worked out.
    expect(comparisonRange({ from: range.to, to: range.from }, 'previous')).toEqual(
      comparisonRange(range, 'previous'),
    );
    expect(comparisonRange(range, { from: '2026-09-02', to: '2026-08-01' })).toEqual({
      from: '2026-08-01',
      to: '2026-09-02',
    });
    // Across a month end and a leap day.
    expect(comparisonRange({ from: '2028-03-01', to: '2028-03-01' }, 'previous')).toEqual({
      from: '2028-02-29',
      to: '2028-02-29',
    });
    expect(comparisonRange({ from: '2028-02-29', to: '2028-03-06' }, 'year')).toEqual({
      from: '2027-02-28',
      to: '2027-03-06',
    });
  });

  it("finds today in the report's time zone", () => {
    const now = new Date('2026-12-15T03:30:00Z');
    expect(reportToday('America/Chicago', now)).toBe('2026-12-14');
    expect(reportToday('Asia/Tokyo', now)).toBe('2026-12-15');
    expect(reportToday(null, now)).toBe('2026-12-15');
  });
});

describe('filters', () => {
  const base = parseReportState('f=country:is:US&f=device:is:mobile');

  it('adds at the end, or in place of a filter on the same dimension and operator', () => {
    const added = addReportFilter(base, {
      dimension: 'source',
      operator: 'is',
      values: ['google'],
    });
    expect(added.filters.map((f) => f.dimension)).toEqual(['country', 'device', 'source']);
    const replaced = addReportFilter(base, {
      dimension: 'country',
      operator: 'is',
      values: ['US', 'DE'],
    });
    expect(replaced.filters[0]!.values).toEqual(['US', 'DE']);
    expect(replaced.filters).toHaveLength(2);
    expect(base.filters[0]!.values).toEqual(['US']);
  });

  it('removes one, or all', () => {
    expect(removeReportFilter(base, 0).filters.map((f) => f.dimension)).toEqual(['device']);
    expect(clearReportFilters(base).filters).toEqual([]);
  });

  it('toggles on click: the same value removes, another value replaces, a new dimension adds', () => {
    expect(toggleReportFilter(base, 'country', 'US')).toMatchObject({
      reason: 'filter-remove',
      state: { filters: [{ dimension: 'device' }] },
    });
    expect(toggleReportFilter(base, 'country', 'DE')).toMatchObject({
      reason: 'filter-change',
      state: { filters: [{ values: ['DE'] }, { dimension: 'device' }] },
    });
    expect(toggleReportFilter(base, 'browser', 'Safari').reason).toBe('filter-add');
  });

  it('cuts long values at 24 characters, whole characters only', () => {
    expect(truncateReportValue('United States')).toEqual({
      text: 'United States',
      truncated: false,
    });
    const cut = truncateReportValue('/blog/privacy-first-analytics-for-everyone');
    expect(cut.truncated).toBe(true);
    expect(Array.from(cut.text)).toHaveLength(24);
    expect(cut.text.endsWith('…')).toBe(true);
    expect(truncateReportValue('👩‍💻'.repeat(30), 4).text).not.toContain('�');
  });
});

describe('dimensions', () => {
  it('keeps the first registration of a key and skips invalid keys', () => {
    const merged = mergeReportDimensions(dimensions, [
      { key: 'country', label: 'Land' },
      { key: 'form', label: 'Form', group: 'Forms', package: 'artisanpack-ui/forms' },
      { key: 'bad key', label: 'Bad' },
    ]);
    expect(merged.find((d) => d.key === 'country')!.label).toBe('Country');
    expect(merged.map((d) => d.key)).toContain('form');
    expect(merged.map((d) => d.key)).not.toContain('bad key');
  });

  it('groups them for Add filter in first-seen order, ungrouped last', () => {
    expect(groupReportDimensions(dimensions).map((g) => [g.group, g.dimensions.length])).toEqual([
      ['Audience', 2],
      ['Content', 1],
      ['Traffic', 1],
      ['', 1],
    ]);
  });
});

describe('text', () => {
  it('describes a filter with its labels', () => {
    expect(
      describeReportFilter(
        { dimension: 'country', operator: 'is', values: ['US', 'DE'] },
        { dimensions },
      ),
    ).toEqual({
      dimension: 'Country',
      operator: 'is any of',
      value: 'United States, Germany',
      text: 'Country is any of United States, Germany',
    });
    expect(
      describeReportFilter({ dimension: 'browser', operator: 'is_not', values: ['Safari'] }).text,
    ).toBe('browser is not Safari');
    expect(
      describeReportFilter(
        { dimension: 'goal', operator: 'completed', values: ['Signup'] },
        { dimensions },
      ).text,
    ).toBe('Goal completed Signup');
    expect(
      describeReportFilter({ dimension: 'x', operator: 'starts_with', values: ['a'] }).operator,
    ).toBe('starts with');
  });

  it('builds the one announcement a change gets, in the strings given', () => {
    const filter = { dimension: 'country', operator: 'is', values: ['US', 'DE'] };
    expect(reportChangeAnnouncement({ reason: 'filter-add', filter }, { dimensions })).toBe(
      'Filter added: Country is any of United States, Germany. Report updating.',
    );
    expect(reportChangeAnnouncement({ reason: 'filter-remove', filter }, { dimensions })).toBe(
      'Filter removed: Country is any of United States, Germany. Report updating.',
    );
    expect(reportChangeAnnouncement({ reason: 'filters-clear' })).toBe(
      'All filters cleared. Report updating.',
    );
    expect(reportChangeAnnouncement({ reason: 'range' })).toBe('Report updating.');
    expect(
      reportChangeAnnouncement(
        {
          reason: 'filter-add',
          filter: { dimension: 'device', operator: 'is', values: ['mobile'] },
        },
        {
          dimensions,
          strings: {
            added: 'Filter hinzugefügt: {filter}. Bericht wird aktualisiert.',
            filter: '{dimension} {operator} {value}',
            operators: { is: 'ist gleich' },
          },
        },
      ),
    ).toBe('Filter hinzugefügt: Device ist gleich mobile. Bericht wird aktualisiert.');
  });
});

describe('pushReportState', () => {
  const fakes = (search = '') => {
    const calls: [string, string][] = [];
    return {
      calls,
      history: {
        pushState: (_s: unknown, _t: string, url?: string | URL | null) =>
          calls.push(['push', String(url)]),
        replaceState: (_s: unknown, _t: string, url?: string | URL | null) =>
          calls.push(['replace', String(url)]),
      },
      location: { pathname: '/admin/analytics/overview', search, hash: '#trend' },
    };
  };

  it('pushes one entry per committed change, keeping the path and hash', () => {
    const { calls, history, location } = fakes('?range=7d&cmp=previous');
    const state = parseReportState(`?${CANVAS}`);
    expect(pushReportState(state, { history, location })).toBe(true);
    expect(calls).toEqual([['push', `/admin/analytics/overview?${CANVAS}#trend`]]);
  });

  it('writes nothing when the URL already holds the state, and replaces when asked', () => {
    const { calls, history, location } = fakes(`?${CANVAS}`);
    expect(pushReportState(parseReportState(CANVAS), { history, location })).toBe(false);
    expect(
      pushReportState(parseReportState('range=7d'), { history, location, replace: true }),
    ).toBe(true);
    expect(calls).toEqual([['replace', '/admin/analytics/overview?range=7d&cmp=previous#trend']]);
  });

  it('keeps a path that starts with // on this origin', () => {
    const calls: string[] = [];
    const history = {
      pushState: (_s: unknown, _t: string, url?: string | URL | null) => calls.push(String(url)),
      replaceState: () => undefined,
    };
    const location = { pathname: '//evil.example/analytics', search: '', hash: '' };
    expect(pushReportState(parseReportState('range=7d'), { history, location })).toBe(true);
    expect(calls[0]).toMatch(/^\/evil\.example\/analytics\?/);
  });
});

describe('untrusted time zones', () => {
  it('drops a time zone Intl does not know, so a crafted link cannot throw', () => {
    const state = parseReportState('?tz=Not/AZone&range=7d');
    expect(state.timeZone).not.toBe('Not/AZone');
    expect(() => reportToday(state.timeZone)).not.toThrow();
    expect(parseReportState('?tz=America%2FChicago').timeZone).toBe('America/Chicago');
  });

  it('reads today in UTC for an unknown zone', () => {
    const now = new Date('2026-12-15T03:00:00Z');
    expect(reportToday('Not/AZone', now)).toBe(reportToday('UTC', now));
  });
});

describe('inherited names', () => {
  it('reads an operator named after an Object.prototype member as itself', () => {
    const described = describeReportFilter({
      dimension: 'country',
      operator: 'constructor',
      values: ['US'],
    });
    expect(described.operator).toBe('constructor');
    expect(described.text).toBe('country constructor US');
    expect(describeReportFilter(parseReportState('f=country:toString:US').filters[0]!).text).toBe(
      'country toString US',
    );
  });

  it('keeps view entries named after Object.prototype members', () => {
    const state = parseReportState('view.constructor=x&view.toString=y');
    expect(state.view.constructor).toBe('x');
    expect(state.view.toString).toBe('y');
    expect(serializeReportState(state)).toContain('view.constructor=x&view.toString=y');
  });
});

describe('date bounds', () => {
  it('takes only years 1000 to 9999', () => {
    expect(isReportDate('0999-01-01')).toBe(false);
    expect(isReportDate('0100-03-01')).toBe(false);
    expect(isReportDate('1000-01-01')).toBe(true);
    expect(isReportDate('9999-12-31')).toBe(true);
  });

  it('falls back to the default range for a span over ten years', () => {
    expect(parseReportState('from=0100-01-01&to=9999-12-31').range).toEqual({ preset: '28d' });
    expect(parseReportState('from=1000-01-01&to=9999-12-31').range).toEqual({ preset: '28d' });
    expect(parseReportState('cmp_from=1000-01-01&cmp_to=9999-12-31').comparison).toBe('previous');
    expect(parseReportState('from=2020-01-01&to=2026-12-31').range).toEqual({
      from: '2020-01-01',
      to: '2026-12-31',
    });
  });

  it('keeps comparisons in ISO form near the lower bound, or gives none', () => {
    const near = comparisonRange({ from: '1000-03-01', to: '1000-03-02' }, 'previous');
    expect(near).toEqual({ from: '1000-02-27', to: '1000-02-28' });
    for (const date of Object.values(near!)) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(comparisonRange({ from: '1000-01-01', to: '1000-01-02' }, 'previous')).toBeNull();
    expect(comparisonRange({ from: '1000-03-01', to: '1000-03-05' }, 'year')).toBeNull();
    expect(comparisonRange({ from: '1001-03-01', to: '1001-03-05' }, 'year')).toEqual({
      from: '1000-03-01',
      to: '1000-03-05',
    });
  });
});

describe('untrusted query limits', () => {
  it('keeps at most REPORT_MAX_FILTERS filters', () => {
    const query = Array.from({ length: 100 }, (_, i) => `f=page:is:p${i}`).join('&');
    expect(parseReportState(query).filters).toHaveLength(REPORT_MAX_FILTERS);
  });

  it('keeps at most REPORT_MAX_VALUES values a filter and drops long ones', () => {
    const values = Array.from({ length: 1000 }, (_, i) => `v${i}`).join(',');
    expect(parseReportState(`f=page:is:${values}`).filters[0]!.values).toHaveLength(
      REPORT_MAX_VALUES,
    );
    const long = 'x'.repeat(REPORT_MAX_VALUE_LENGTH + 1);
    expect(parseReportState(`f=page:is:${long},ok`).filters[0]!.values).toEqual(['ok']);
    expect(parseReportState(`bots=${long}`).params).toEqual([]);
  });

  it('keeps at most REPORT_MAX_PARAMS view entries and other parameters', () => {
    const views = Array.from({ length: 80 }, (_, i) => `view.w${i}=a`).join('&');
    const params = Array.from({ length: 80 }, (_, i) => `p${i}=a`).join('&');
    const state = parseReportState(`${views}&${params}`);
    expect(Object.keys(state.view)).toHaveLength(REPORT_MAX_PARAMS);
    expect(state.params).toHaveLength(REPORT_MAX_PARAMS);
  });
});
