/**
 * ReportShell's page registry (#177, D-075): the order, grouping, current
 * page and credit every stack shows from the same registrations.
 */
import {
  currentReportPage,
  groupReportPages,
  REPORT_PAGE_CREDIT,
  reportPageCredit,
  reportPages,
  sortReportPages,
  type ReportPage,
} from '../src/data/report-pages';

const groups = [
  { id: 'reports', label: 'Reports' },
  { id: 'conversions', label: 'Conversions' },
];

const pages: ReportPage[] = [
  { id: 'settings', label: 'Settings', href: '/analytics/settings', utility: true },
  { id: 'goals', label: 'Goals', href: '/analytics/goals', group: 'conversions', order: 10 },
  {
    id: 'forms',
    label: 'Forms',
    href: '/analytics/forms',
    group: 'conversions',
    package: 'artisanpack-ui/forms',
  },
  { id: 'pages', label: 'Pages', href: '/analytics/pages', group: 'reports', order: 30 },
  {
    id: 'acquisition',
    label: 'Acquisition',
    href: '/analytics/acquisition',
    group: 'reports',
    order: 10,
  },
  { id: 'overview', label: 'Overview', href: '/analytics' },
  { id: 'realtime', label: 'Realtime', href: '/analytics/realtime' },
  { id: 'shop', label: 'Shop', href: '/analytics/shop', group: 'commerce' },
];

const ids = (list: ReportPage[]) => list.map((page) => page.id);

describe('report pages', () => {
  it('orders ungrouped pages first, then listed groups, unlisted groups, utility pages', () => {
    expect(ids(sortReportPages(pages, { groups }))).toEqual([
      'overview',
      'realtime',
      'acquisition',
      'pages',
      'goals',
      'forms',
      'shop',
      'settings',
    ]);
  });

  it('orders by order, then label in the locale, then registration', () => {
    const list = sortReportPages([
      { id: 'b', label: 'Écart', href: '/b' },
      { id: 'a', label: 'eau', href: '/a' },
      { id: 'c', label: 'Zed', href: '/c', order: 1 },
      { id: 'd', label: 'eau', href: '/d' },
    ]);
    expect(ids(list)).toEqual(['c', 'a', 'd', 'b']);
  });

  it('keeps the last registration of an id and drops hidden or malformed pages', () => {
    const list = reportPages([
      { id: 'forms', label: 'Forms', href: '/forms', package: 'artisanpack-ui/forms' },
      null,
      { id: '', label: 'No id', href: '/x' },
      { id: 'secret', label: 'Secret', href: '/s', hidden: true },
      { id: 'forms', label: 'Form entries', href: '/forms' },
    ]);
    expect(list).toEqual([{ id: 'forms', label: 'Form entries', href: '/forms' }]);
  });

  it('groups pages with their titles and sets the utility pages apart', () => {
    const nav = groupReportPages(pages, { groups });
    expect(nav.groups.map((g) => [g.id, g.label, ids(g.pages)])).toEqual([
      ['', undefined, ['overview', 'realtime']],
      ['reports', 'Reports', ['acquisition', 'pages']],
      ['conversions', 'Conversions', ['goals', 'forms']],
      ['commerce', undefined, ['shop']],
    ]);
    expect(ids(nav.utility)).toEqual(['settings']);
    expect(groupReportPages([])).toEqual({ groups: [], utility: [] });
  });

  it('finds the current page by id, href, URL or the longest path prefix', () => {
    expect(currentReportPage(pages, 'goals')?.id).toBe('goals');
    expect(currentReportPage(pages, '/analytics/pages/')?.id).toBe('pages');
    expect(currentReportPage(pages, 'https://acme.test/analytics/realtime?site=acme#top')?.id).toBe(
      'realtime',
    );
    expect(currentReportPage(pages, '/analytics/acquisition/campaigns/spring')?.id).toBe(
      'acquisition',
    );
    expect(currentReportPage(pages, '/analytics/unknown')?.id).toBe('overview');
    expect(currentReportPage(pages, '/elsewhere')).toBeUndefined();
    expect(currentReportPage(pages, null)).toBeUndefined();
  });

  it('credits a package page, in a translated pattern', () => {
    const forms = pages.find((page) => page.id === 'forms');
    expect(reportPageCredit(forms)).toBe('Provided by artisanpack-ui/forms');
    expect(reportPageCredit(forms, 'Bereitgestellt von {package}')).toBe(
      'Bereitgestellt von artisanpack-ui/forms',
    );
    expect(reportPageCredit(pages[5])).toBe('');
    expect(REPORT_PAGE_CREDIT).toContain('{package}');
  });
});

describe('untrusted registrations', () => {
  it('leaves out a page whose href is javascript: or another non-http scheme', () => {
    const shown = reportPages([
      { id: 'a', label: 'A', href: 'javascript:alert(1)' },
      { id: 'b', label: 'B', href: ' JavaScript:alert(1)' },
      { id: 'c', label: 'C', href: 'java\tscript:alert(1)' },
      { id: 'd', label: 'D', href: 'data:text/html,x' },
      { id: 'e', label: 'E', href: '/analytics/e' },
      { id: 'f', label: 'F', href: 'https://example.com/f' },
      { id: 'g', label: 'G', href: 'pages?tab=1' },
    ]);
    expect(shown.map((page) => page.id)).toEqual(['e', 'f', 'g']);
  });

  it('reads a path of many slashes in linear time', () => {
    const pages: ReportPage[] = [{ id: 'o', label: 'O', href: '/analytics' }];
    const start = performance.now();
    currentReportPage(pages, '/analytics' + '/'.repeat(80_000) + 'x');
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe('Laravel-style locales', () => {
  it('sorts with a pt_BR locale instead of throwing', () => {
    const list = sortReportPages(
      [
        { id: 'b', label: 'Ônibus', href: '/b' },
        { id: 'a', label: 'Abacaxi', href: '/a' },
      ],
      { locale: 'pt_BR' },
    );
    expect(ids(list)).toEqual(['a', 'b']);
  });
});

describe('protocol-relative hrefs and credit patterns', () => {
  it('drops hrefs that link to another origin without a scheme', () => {
    const shown = reportPages([
      { id: 'a', label: 'A', href: '//evil.example/x' },
      { id: 'b', label: 'B', href: '/\\evil.example' },
      { id: 'c', label: 'C', href: '\\\\evil.example' },
      { id: 'd', label: 'D', href: ' //evil.example' },
      { id: 'e', label: 'E', href: '/analytics' },
      { id: 'f', label: 'F', href: 'https://acme.test/analytics' },
    ]);
    expect(shown.map((page) => page.id)).toEqual(['e', 'f']);
  });

  it('credits a package name holding replacement patterns as written', () => {
    const page = { id: 'x', label: 'X', href: '/x', package: 'a$&b' };
    expect(reportPageCredit(page)).toBe('Provided by a$&b');
    expect(reportPageCredit({ ...page, package: "$`$'$$" })).toBe("Provided by $`$'$$");
    expect(reportPageCredit(page, '{package} · {package}')).toBe('a$&b · a$&b');
  });
});
