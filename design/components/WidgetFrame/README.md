# WidgetFrame

The frame every report widget shares, wherever it sits: on a report page, on an Overview, or dropped onto a host's own page. A Card with a header that says what the widget is and what it covers, a body, a footer, and the report's shared states at widget scale.

## Anatomy

Root `.apui-widget-frame`: a Card's surface, edge and radius. Each part carries `data-part`, scoped by `data-scope="widget-frame"`, and each package also exposes it through `classes`. Parts: header (titleGroup, status, actions), titleGroup (title, description, scope, filters), scope (scopeText, its text, then reportLink, a Link; compact cuts only scopeText, so the link stays whole and its focus ring shows), filters (filterIcon, then filterList, a list of filter items), progress (refreshing only), body, state (loading, empty or error, inside the body) and footer.

```
┌──────────────────────────────────────────────────────┐
│ Top pages                              Updating  ⋯   │  title · status · actions
│ Sessions by page                                     │  description
│ acme.com · Last 28 days vs previous 28 · Open in …   │  scope · reportLink
│ ⏷ Country is United States · Device is Mobile        │  filterIcon · filterList
│ ━━━━━━━━                                             │  progress (refreshing)
│ body                                                 │
├──────────────────────────────────────────────────────┤
│ footer                                               │
└──────────────────────────────────────────────────────┘
```

## Props

| Prop | Values | Default |
|---|---|---|
| `title` | string, required | — |
| `headingLevel` | 2 to 6 | 3 |
| `description` | text | — |
| `scope` | text: site · range · comparison | — |
| `reportHref` / `reportLabel` | URL / string | — / Open report |
| `filters` | list of readable strings | — |
| `size` | compact · full | full |
| `state` | ready · loading · refreshing · stale · empty · error | ready |
| `refreshingLabel`, `loadingLabel`, `staleLabel`, `emptyText` | strings | Updating, Loading, Processing, No data for this period. |
| `error` | string | — |
| `actions`, `footer`, `loadingState`, `emptyState`, `errorState` | content | — |

## Scope and filters

Inside a report shell the global bar says what every widget covers, so the scope and filter lines are left out. Outside it (a widget embedded on a host's page, a widget in a digest) the frame states its own: the scope line names the site, the range and the comparison ("acme.com · Last 28 days vs previous 28"), with a link to the full report filtered the same way, and the filter line lists the filters, read-only, after a filter icon. Both are muted body-sm text. Filters are separated by middle dots that are generated and never read; the list is named "Filters".

## Sizes

| Size | Padding | Title | Scope and filter lines |
|---|---|---|---|
| full | `--apui-card-padding` | heading-sm, semibold | wrap |
| compact | 12px | body-md, semibold | one line each, ending in an ellipsis |

The content decides what each size shows (5 rows or 10, a chart or only the table); the frame only sets the spacing.

## States

| State | Look |
|---|---|
| ready | The content |
| loading (`aria-busy`) | The state part holds the loading content (Skeletons in the content's final shape: label line, value block, chart area, table rows at row height; three text lines when unset), shown after 300ms so fast queries never flash. Hidden text says Loading |
| refreshing (`aria-busy`) | The old content stays in place at 55% opacity, under a 3px indeterminate primary progress line; the header shows an xs spinner and "Updating". Nothing moves: new content replaces old in one paint |
| stale | The content stays at full strength; a soft info Badge ("Processing") sits in the header, and the footer says why and since when ("Last hour still counting · 2 min ago") |
| empty | The state part, centred: the empty text, or the emptyState content (an EmptyState) |
| error | The state part, centred, in `--apui-color-error-text`: the message, or the errorState content (an Alert with Retry) |

The state part is at least 120px tall (64px compact), so a widget keeps its size across states. After the first load a widget never blanks again: later changes are refreshing, not loading.

## Accessibility

- The title is a real heading at `headingLevel` and names the root through `aria-labelledby`. Use 2 on a host's page with no other headings above the widget, 3 under a report's page header.
- Loading and refreshing set `aria-busy` on the root. The frame never announces anything: the page's Announcer says when new numbers land, once.
- The skeleton is hidden from screen readers; the loading state's hidden text is `loadingLabel`.
- Refreshing's dimmed values are a passing state, marked busy, with a visible "Updating" status; they're never the only copy of a number for long.
- The scope, filters, states and status are text, never colour alone. The error keeps 4.5:1.
- The progress line is hidden from screen readers, stops (full width, 60% opacity) under reduced motion, runs in the reading direction, and is Highlight in forced colors, where the frame keeps a CanvasText edge.

## WidgetFrame or DashboardWidget

DashboardWidget is the frame on a DashboardGrid that people arrange: it adds the grip, the size chip, the remove button and the resize handle. WidgetFrame is the frame of a report widget whose place is fixed: it adds the scope and filter lines, the status, and refreshing and stale. A report widget placed on a user-arranged dashboard renders its content in the DashboardWidget, not a WidgetFrame inside it.

## Do

- Show the scope and filter lines whenever the widget is outside the report shell, so its numbers are never read without their range.
- Keep the old content while refreshing; switch to loading only when there's nothing to show yet.
- Give the loading state the content's final shape.

## Don’t

- Don't nest a WidgetFrame in a Card or another frame.
- Don't announce from inside a widget; dispatch to the page's Announcer.
- Don't put filters that can be changed here: this line is read-only. The global bar changes filters.
