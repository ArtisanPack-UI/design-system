# ReportShell

The frame for report pages: AppShell with a navigation that packages add pages to, the GlobalBar and PageHeader slots, the page's loading, refreshing, stale, empty and error states, and the page's Announcer. Embedded in another admin, it hands the sidebar to the host.

## Anatomy

Root `.apui-report-shell`. Standalone it is also `.apui-app-shell` and reuses AppShell's parts (skip-link, sidebar, brand, footer, collapse-trigger, main, content). Its own parts, scoped `report-shell`: mobile-bar (nav-trigger, title, mobile-actions), global-bar, busy, notice, page-header, credit, nav (nav-list, nav-link, utility; embedded only), state and announcer (an `.apui-announcer`).

Order, standalone: mobile bar (under 48rem), GlobalBar (the busy line hangs under it), notice, PageHeader, credit, content. Embedded: PageHeader, credit, nav, GlobalBar, notice, content.

## Props

| Prop | Values | Default |
|---|---|---|
| `pages` | array — The registry: `{ id, label, href, icon?, group?, order?, package?, badge?, utility?, hidden? }` | — |
| `groups` | array — Group ids in order, with titles | — |
| `current` | string — An id or a path | request path (Livewire) |
| `embedded` | boolean | false |
| `state` | ready · loading · refreshing · stale · empty · error | ready |
| `globalBar`, `pageHeader`, `notice`, `emptyState`, `errorState`, `mobileActions` | node | — |
| `collapsed`, `collapsible`, `brand`, `footer` | as AppShell | — |
| `navOpen` | boolean — The mobile navigation Drawer | false |
| `label` | string — Names the navigation | Reports |
| `navTriggerLabel` · `busyLabel` · `creditLabel` | string | Open navigation · Report updating · Provided by {package} |

## The page registry

The app and every installed package register pages; the shell orders them with `sortReportPages` (group as `groups` lists them, ungrouped first; then `order`, default 100; then label in the locale) and groups them with `groupReportPages`. A later registration with the same id replaces an earlier one; `hidden` pages are left out; `utility` pages (Settings) come last in the sidebar and sit at the end of the embedded links. `currentReportPage` matches an id, a path, or the longest href under the path, so a drill-down keeps its report current. A package's page is credited under its header with `creditLabel`.

## States

| State | Look |
|---|---|
| ready | The content |
| loading | Content `aria-busy`; the app's skeletons in the final layout. The bar and header never are skeletons |
| refreshing | Old content at 55% opacity under a 3px indeterminate Progress in the gap under the bar; nothing moves. Full opacity in forced colors |
| stale | `notice` under the bar, such as an info Alert, "Still processing the last hour" |
| empty · error | `emptyState` or `errorState` replaces the content |

## Width

| Width | Navigation |
|---|---|
| 64rem and up | AppShell's sidebar |
| 48rem to 64rem | The sidebar's icons only, labels kept for screen readers and shown as Tooltips; no collapse button |
| Under 48rem | No sidebar: the mobile bar's menu button opens the same navigation in a Drawer |
| Embedded | Underline links under the page header, scrolling sideways when they don't fit; utility pages as ghost icon buttons at the end |

## Tokens

--apui-sidebar-width, --apui-sidebar-width-collapsed, --apui-shell-gutter, --apui-navbar-height, --apui-surface-page, --apui-surface-default, --apui-border-muted, --apui-text-default, --apui-text-muted, --apui-color-primary, --apui-selected-indicator-width, --apui-progress-height (3px in the busy line)

## Accessibility

- Standalone keeps AppShell's skip link, aside and main landmarks. Embedded adds none (the host has them), only a nav named with `label`.
- The current page carries `aria-current=page` wherever the navigation shows. The embedded navigation is links, not tabs: each opens a page.
- The mobile Drawer is modal: focus moves in and returns to the menu button on close.
- The page's one Announcer lives here; widgets dispatch `announce` events and never announce on their own.
- Loading and refreshing set `aria-busy` on the content; the busy line is named "Report updating". It is rendered with `hidden` in every state but refreshing, so headless mode drops it too (D-012).
- Logical properties throughout: the sidebar moves to the inline end and the embedded links mirror in RTL.

## Do

- Register a package's report pages through the registry, so every host lists them in the same order.
- Keep the bar and header in place in every state; they come from the URL.

## Don’t

- Don't blank the page on a refresh; dim the old numbers until the new ones replace them.
- Don't add a second page-level notice; one sits under the bar.
