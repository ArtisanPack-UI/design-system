/**
 * ReportShell's page registry (#177, D-075, G18): the shape of a report
 * page that a package adds to the shell, and the pure helpers every stack
 * uses to order, group and find them, so the sidebar, the embedded Tabs and
 * the mobile navigation list the same pages in the same order. Livewire UI
 * Components ports them to PHP with the same names.
 *
 * Order: groups in the order `groups` lists them (pages without a group
 * first, then groups not listed, by name), then each page's `order`
 * (default 100), then its label in the locale. `utility` pages (Settings)
 * come last in the sidebar and leave the embedded Tabs for the header.
 * A page registered twice under the same `id` keeps the last registration,
 * so an app can replace a package's page; `hidden` pages are left out.
 */
import { normalizeLocale } from '../i18n';

/** A report page in the shell's navigation. */
export interface ReportPage {
  /** A stable id, unique across packages, such as `overview` or `forms`. */
  id: string;
  /** The name in the navigation and the page header. Translated by the registering package. */
  label: string;
  /** Where the page lives. */
  href: string;
  /** An icon name from the icon set, shown in the sidebar (and alone when it's collapsed). */
  icon?: string;
  /** The navigation group's id, such as `reports`; groups are titled by `groups`. */
  group?: string;
  /** Position within its group; lower first. @defaultValue 100 */
  order?: number;
  /** The package that registered it, credited on its page: "Provided by artisanpack-ui/forms". */
  package?: string;
  /** A count or short status beside the label, such as "Beta". */
  badge?: string;
  /** Settings-style page: last in the sidebar, a header button when embedded. */
  utility?: boolean;
  /** Left out of the navigation, such as a page the user can't see. */
  hidden?: boolean;
}

/** A navigation group: its id, its title (when it has one) and its pages, in order. */
export interface ReportPageGroup {
  /** The group's id; '' for pages without a group. */
  id: string;
  /** The section title, from `groups`; none for the ungrouped pages. */
  label?: string;
  pages: ReportPage[];
}

/** How to order and title the groups. */
export interface ReportPageOptions {
  /** Groups in display order, with their titles. */
  groups?: ReadonlyArray<{ id: string; label?: string }>;
  /** BCP 47 locale for comparing labels. */
  locale?: string;
}

/** The registered pages grouped for the navigation, and the utility pages apart. */
export interface ReportNavigation {
  groups: ReportPageGroup[];
  /** Settings-style pages: the sidebar's last items, the embedded header's buttons. */
  utility: ReportPage[];
}

/** The order a page without one takes. */
export const REPORT_PAGE_ORDER = 100;

/** The credit line under a package's page header. Translate it; `{package}` is the package. */
export const REPORT_PAGE_CREDIT = 'Provided by {package}';

const orderOf = (page: ReportPage) =>
  typeof page.order === 'number' && Number.isFinite(page.order) ? page.order : REPORT_PAGE_ORDER;

/** The pages to show: the last registration of each id, without hidden or malformed ones. */
export function reportPages(pages: ReadonlyArray<ReportPage | null | undefined>): ReportPage[] {
  const byId = new Map<string, ReportPage>();
  for (const page of pages) {
    if (
      !page ||
      typeof page.id !== 'string' ||
      !page.id ||
      typeof page.label !== 'string' ||
      !safeHref(page.href)
    ) {
      continue;
    }
    byId.delete(page.id);
    byId.set(page.id, page);
  }
  return [...byId.values()].filter((page) => !page.hidden);
}

/** The pages in navigation order (see the module notes). */
export function sortReportPages(
  pages: ReadonlyArray<ReportPage | null | undefined>,
  options: ReportPageOptions = {},
): ReportPage[] {
  const listed = (options.groups ?? []).map((group) => group.id);
  const collator = new Intl.Collator(normalizeLocale(options.locale), {
    sensitivity: 'base',
    numeric: true,
  });
  const rank = (page: ReportPage): [number, string] => {
    const group = page.group ?? '';
    if (!group) return [-1, ''];
    const at = listed.indexOf(group);
    return at === -1 ? [listed.length, group] : [at, ''];
  };
  return reportPages(pages)
    .map((page, index) => ({ page, index }))
    .sort((a, b) => {
      const utility = Number(Boolean(a.page.utility)) - Number(Boolean(b.page.utility));
      if (utility) return utility;
      const [ra, na] = rank(a.page);
      const [rb, nb] = rank(b.page);
      if (ra !== rb) return ra - rb;
      if (na !== nb) return collator.compare(na, nb);
      const order = orderOf(a.page) - orderOf(b.page);
      if (order) return order;
      return collator.compare(a.page.label, b.page.label) || a.index - b.index;
    })
    .map(({ page }) => page);
}

/** The pages grouped for the sidebar and the mobile navigation, with the utility pages apart. */
export function groupReportPages(
  pages: ReadonlyArray<ReportPage | null | undefined>,
  options: ReportPageOptions = {},
): ReportNavigation {
  const titles = new Map((options.groups ?? []).map((group) => [group.id, group.label]));
  const groups: ReportPageGroup[] = [];
  const utility: ReportPage[] = [];
  for (const page of sortReportPages(pages, options)) {
    if (page.utility) {
      utility.push(page);
      continue;
    }
    const id = page.group ?? '';
    let group = groups[groups.length - 1];
    if (!group || group.id !== id) {
      group = { id, pages: [] };
      const label = titles.get(id);
      if (id && label) group.label = label;
      groups.push(group);
    }
    group.pages.push(page);
  }
  return { groups, utility };
}

/**
 * The current page: the one whose `id` is `current`, else the one whose
 * `href` is `current` (a path, or a full URL whose path matches), else the
 * one whose `href` is the longest prefix of the path, so a drill-down under
 * `/analytics/acquisition/campaigns` keeps Acquisition current.
 */
export function currentReportPage(
  pages: ReadonlyArray<ReportPage | null | undefined>,
  current: string | null | undefined,
): ReportPage | undefined {
  if (!current) return undefined;
  const shown = reportPages(pages);
  const byId = shown.find((page) => page.id === current);
  if (byId) return byId;
  const path = pathOf(current);
  let best: ReportPage | undefined;
  let length = -1;
  for (const page of shown) {
    const href = pathOf(page.href);
    if (href === path) return page;
    const prefix = href.endsWith('/') ? href : `${href}/`;
    if (href && href !== '/' && path.startsWith(prefix) && href.length > length) {
      best = page;
      length = href.length;
    }
  }
  return best;
}

/** The credit line for a package's page, or '' for the shell's own. */
export function reportPageCredit(
  page: ReportPage | null | undefined,
  label: string = REPORT_PAGE_CREDIT,
): string {
  if (!page?.package) return '';
  const name = page.package;
  // A function, so `$&` or `$'` in the name is never read as a replacement pattern.
  return label.replace(/\{package\}/g, () => name);
}

/**
 * A relative href on the same site, or an absolute http(s) one: never
 * `javascript:` or another scheme, and never protocol-relative (`//evil`,
 * `/\\evil`), which links to another origin.
 */
function safeHref(href: unknown): boolean {
  if (typeof href !== 'string') return false;
  // Browsers drop control characters and whitespace in a URL, so `java\tscript:` is still a scheme.
  // eslint-disable-next-line no-control-regex
  const stripped = href.replace(/[\u0000-\u0020]/g, '');
  // Browsers read `\` as `/` in http(s) URLs, so `/\host` and `\\host` are protocol-relative too.
  if (/^[\\/]{2}/.test(stripped)) return false;
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(stripped);
  return !scheme || /^https?$/i.test(scheme[1] ?? '');
}

/** A URL's path without its query, hash or trailing slash. */
function pathOf(url: string): string {
  let path = String(url ?? '');
  try {
    if (/^[a-z][a-z\d+.-]*:/i.test(path)) path = new URL(path).pathname;
  } catch {
    // Not a URL: read it as a path.
  }
  path = path.replace(/[?#].*$/, '');
  while (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path;
}
