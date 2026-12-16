---
title: Components
menu_order: 40
---

# Components

Every component has the same props, parts, events and keyboard behavior in each stack it ships in. All but three ship in all three stacks; ImageLibrary, StreamableContent and ThemePreview are Livewire-only. Each component's page has a tab per stack (Blade, React and Vue) with live examples, and tables of its props, parts, slots and events.

| Stack | Tag or import |
|---|---|
| Livewire / Blade | `<x-artisanpack-button>` |
| React | `import { Button } from '@artisanpack-ui/react'` |
| Vue | `import { Button } from '@artisanpack-ui/vue'` |

Names follow each stack's conventions: `leadingIcon` in React and Vue is `leading-icon` in Blade, and a value bound with `value` and `onValueChange` in React is `v-model` in Vue and `wire:model` in Livewire. The component pages show the right form under each tab.

## Actions

| Component | Description |
|---|---|
| [Button](https://docs.artisanpackui.dev/documentation/design-system/components/button) | Triggers an action. |
| [Link](https://docs.artisanpackui.dev/documentation/design-system/components/link) | Navigates somewhere. |
| [Clipboard](https://docs.artisanpackui.dev/documentation/design-system/components/clipboard) | Copies a value with clear confirmation: a copy button, an icon button with a confirmation tooltip, or a copy field showing the value beside its button. |
| [Swap](https://docs.artisanpackui.dev/documentation/design-system/components/swap) | A two-state toggle that swaps its on and off content, such as a sun and a moon: a native checkbox with an accessible name over the content, with an optional fade or rotate. |

## Forms

| Component | Description |
|---|---|
| [Form](https://docs.artisanpackui.dev/documentation/design-system/components/form) | A native form that lays out its fields with the field gap and ends with an actions row. |
| [Fieldset](https://docs.artisanpackui.dev/documentation/design-system/components/fieldset) | Groups related fields under a legend (title and description), as a panel, a divided section or plain. |
| [Input](https://docs.artisanpackui.dev/documentation/design-system/components/input) | Single-line text entry with a visible label, hint and error. |
| [Password](https://docs.artisanpackui.dev/documentation/design-system/components/password) | Password entry in Input's field anatomy, with a reveal toggle, an optional strength meter and live requirements. |
| [LockedField](https://docs.artisanpackui.dev/documentation/design-system/components/locked-field) | A setting the app's config file fixes, shown where it would be edited: the value read-only with a lock and a "Set in config" badge, and why it can't be changed here, naming the file and the config key. |
| [Pin](https://docs.artisanpackui.dev/documentation/design-system/components/pin) | A row of single-character cells for one-time codes. |
| [Textarea](https://docs.artisanpackui.dev/documentation/design-system/components/textarea) | Multi-line text entry. |
| [Select](https://docs.artisanpackui.dev/documentation/design-system/components/select) | Chooses one value from a short list with the native select element. |
| [Combobox](https://docs.artisanpackui.dev/documentation/design-system/components/combobox) | A text input that filters a listbox: pick one match, or several shown as removable chips, and optionally create a value that isn't listed. |
| [FilterChip](https://docs.artisanpackui.dev/documentation/design-system/components/filter-chip) | A compact pill in a filter bar over a table, board or list: it names a filter, shows its value and whether it's applied, opens a panel holding the filter's control, and has a clear button once it's applied. |
| [ConditionBuilder](https://docs.artisanpackui.dev/documentation/design-system/components/condition-builder) | Rows of property, operator and value with add and remove, limited to the properties a registry marks as filterable, such as an event goal's "plan is pro"; the value control follows each property's type. |
| [Checkbox](https://docs.artisanpackui.dev/documentation/design-system/components/checkbox) | Turns one option on or off, or selects items in a list or table. |
| [CheckboxGroup](https://docs.artisanpackui.dev/documentation/design-system/components/checkbox-group) | A labeled set of related checkboxes in a fieldset, with a shared hint and error, an optional select-all box, columns and a cards layout. |
| [RadioGroup](https://docs.artisanpackui.dev/documentation/design-system/components/radio-group) | Chooses exactly one option from a small set, with native radios in a fieldset. |
| [SegmentedControl](https://docs.artisanpackui.dev/documentation/design-system/components/segmented-control) | Chooses one setting from a few short options, such as Pinned / Daily / None, as joined segments on a track: a radio group, so it's one tab stop and posts with a form. To switch between panels, use [Tabs](https://docs.artisanpackui.dev/documentation/design-system/components/tabs). |
| [Toggle](https://docs.artisanpackui.dev/documentation/design-system/components/toggle) | A switch for settings that take effect immediately: a native checkbox with role=switch in Checkbox's field anatomy. |
| [Range](https://docs.artisanpackui.dev/documentation/design-system/components/range) | A slider for one value, or two thumbs for a from–to range. |
| [Rating](https://docs.artisanpackui.dev/documentation/design-system/components/rating) | Shows or collects a star score. |
| [ColorPicker](https://docs.artisanpackui.dev/documentation/design-system/components/color-picker) | A color field: a swatch that opens a popover (saturation and brightness area, hue and opacity sliders, format select, eyedropper and preset swatches) and a text value that is always available for typing. |
| [DatePicker](https://docs.artisanpackui.dev/documentation/design-system/components/date-picker) | A text field with a calendar popover for a single date or a range, and with time it's DateTime: date and time in one field. It can draw a comparison range on the same calendar and pick a custom one. |
| [File](https://docs.artisanpackui.dev/documentation/design-system/components/file) | Uploads files by dropping or browsing: a native file input over a drop zone, and a list of the chosen files with their size, progress, errors and a remove button. |
| [Signature](https://docs.artisanpackui.dev/documentation/design-system/components/signature) | Captures a signature by drawing, typing or uploading. |
| [ValidationSummary](https://docs.artisanpackui.dev/documentation/design-system/components/validation-summary) | Lists every error in a form after a failed submit, each linked to its field. |

## Editors and content

| Component | Description |
|---|---|
| [RichTextEditor](https://docs.artisanpackui.dev/documentation/design-system/components/rich-text-editor) | Formatted text editing with a toolbar over the shared prose styles. |
| [CodeEditor](https://docs.artisanpackui.dev/documentation/design-system/components/code-editor) | Editable code in a native textarea, with file tabs, a language select, line numbers, the active line, diagnostics listed in text and a status bar. |
| [Markdown](https://docs.artisanpackui.dev/documentation/design-system/components/markdown) | Renders GitHub-flavored Markdown (tables, task lists, strikethrough, autolinks) with the shared prose styles, and optionally edits it: write and split modes add Write, Preview and Split tabs over a Textarea. |
| [Code](https://docs.artisanpackui.dev/documentation/design-system/components/code) | Read-only code: a block with a header (file name, language and a copy button), optional line numbers and highlighted lines, or inline code in running text. |
| [Kbd](https://docs.artisanpackui.dev/documentation/design-system/components/kbd) | A keyboard key or shortcut, as kbd elements. |
| [Diff](https://docs.artisanpackui.dev/documentation/design-system/components/diff) | Shows the changes between two versions of a text, unified or side by side, with hunks of context around each change and the changed words marked. |
| [Heading](https://docs.artisanpackui.dev/documentation/design-system/components/heading) | A title from the type scale. |
| [Text](https://docs.artisanpackui.dev/documentation/design-system/components/text) | Body text with a size, tone and weight, cut to one line with truncate or to a number of lines with clamp. |
| [TruncateMiddle](https://docs.artisanpackui.dev/documentation/design-system/components/truncate-middle) | Cuts a long path or title in the middle, so its folder and slug both stay readable, with the whole value in a Tooltip and as the accessible name; paths stay left to right. |
| [Email](https://docs.artisanpackui.dev/documentation/design-system/components/email) | Report and notification emails from one document: a table-based HTML part in fixed palette colours that dark clients switch, 600px wide and fluid to 360px, RTL, a bulletproof button, and a plain-text part with the same content. |
| [Divider](https://docs.artisanpackui.dev/documentation/design-system/components/divider) | Separates content with a muted rule: horizontal, vertical or with a label in the middle. |
| [Icon](https://docs.artisanpackui.dev/documentation/design-system/components/icon) | One Lucide icon from the registry at four sizes, or in a soft-colored tile. |

## Data display

| Component | Description |
|---|---|
| [Badge](https://docs.artisanpackui.dev/documentation/design-system/components/badge) | A small, non-interactive label for a status, category or count. For a filter people can open or clear, use a [FilterChip](https://docs.artisanpackui.dev/documentation/design-system/components/filter-chip). |
| [Avatar](https://docs.artisanpackui.dev/documentation/design-system/components/avatar) | A person or organization as an image, initials or an icon. |
| [Stat](https://docs.artisanpackui.dev/documentation/design-system/components/stat) | A single headline number with its label, its change and the context for it. The change's color can follow its sentiment, and a live value updates in place. |
| [KpiCard](https://docs.artisanpackui.dev/documentation/design-system/components/kpi-card) | A headline metric in a Card: a Stat's label, value and change, with a sparkline of its trend beside the value and, when there is one, progress toward a target. |
| [SummaryCallout](https://docs.artisanpackui.dev/documentation/design-system/components/summary-callout) | One sentence that answers the page's question before any chart, its figures marked. Written by AI, it carries an AI label and an Explain popover listing every figure behind it; otherwise it's a plain, rule-based sentence. |
| [Sparkline](https://docs.artisanpackui.dev/documentation/design-system/components/sparkline) | A word-sized trend with no axes: a line, an area or bars, drawn as inline SVG. |
| [Table](https://docs.artisanpackui.dev/documentation/design-system/components/table) | Rows of structured data in real table markup: a toolbar with a title, sortable headers, row selection with a select-all box, expandable rows, loading and empty states, and a footer with Pagination. |
| [Chart](https://docs.artisanpackui.dev/documentation/design-system/components/chart) | A bar, line, area, donut or heatmap chart in a Card, drawn as inline SVG from tokens: series colors --apui-chart-1…6 in fixed order, a recessive grid, and a tooltip on hover and keyboard focus of each mark. A dashed comparison series, annotations, data gaps, unusual days, ranked horizontal bars with an Other row, pattern fills, direct labels, marks that filter the page, and a histogram's threshold and band. |
| [FunnelChart](https://docs.artisanpackui.dev/documentation/design-system/components/funnel-chart) | Where people drop off between the steps of a flow: stepped bars, a row per step with a focusable drop-off and aligned columns, or the same rows side by side for each value of a dimension. |
| [GeoMap](https://docs.artisanpackui.dev/documentation/design-system/components/geo-map) | Where visitors are, as equal tiles per country or region on the sequential ramp, beside the table that lists the same values. Tiles can filter the page, and the map greys out when there's no location data or no regions. |
| [Timeline](https://docs.artisanpackui.dev/documentation/design-system/components/timeline) | Events in order, newest or oldest first, each with an icon or dot marker, a head, a time and optional body text or a card; or one person's sessions grouped by day, then device, with a dashed card for a session linked from before sign-in. |
| [EventLog](https://docs.artisanpackui.dev/documentation/design-system/components/event-log) | A capped, newest-first log of live events: new rows come in at most once a second, repeats are grouped when events come fast, and it holds still while you read it, with new rows waiting behind "N new events · Show". |
| [ListItem](https://docs.artisanpackui.dev/documentation/design-system/components/list-item) | A row with leading, title, description and trailing parts. |
| [Calendar](https://docs.artisanpackui.dev/documentation/design-system/components/calendar) | Events on a month grid, a week, a day or an agenda list, with Today, previous and next, view tabs and an optional New event button. |

## Feedback

| Component | Description |
|---|---|
| [Alert](https://docs.artisanpackui.dev/documentation/design-system/components/alert) | An inline message about the state of a page or section: what happened and what to do next. |
| [Toast](https://docs.artisanpackui.dev/documentation/design-system/components/toast) | A brief, non-blocking message about something that just happened. |
| [SaveStatus](https://docs.artisanpackui.dev/documentation/design-system/components/save-status) | Shows whether autosaved work is saved: saving, saved with how long ago, offline with changes waiting, error and conflict, each as an icon and text. Screen readers hear when the meaning changes, not every save. |
| [LiveIndicator](https://docs.artisanpackui.dev/documentation/design-system/components/live-indicator) | The status of a view that updates on its own: live with how long ago it updated, paused, paused while the tab is hidden, updating, or failing with the age of the numbers on screen. A dot reinforces the text; the page's Announcer reads each pause, failure and resume once. |
| [Announcer](https://docs.artisanpackui.dev/documentation/design-system/components/announcer) | The page's one live region: anything on the page dispatches an announce event, and messages that arrive together are read as one sentence, so filter changes and refreshed numbers are heard once and no widget announces on its own. |
| [RestrictedValue](https://docs.artisanpackui.dev/documentation/design-system/components/restricted-value) | Says that something is hidden from this viewer and what would show it, once per view: a lock and one line, inline or as a notice above a table. It never carries the hidden value. |
| [Loading](https://docs.artisanpackui.dev/documentation/design-system/components/loading) | Shows that work is in progress: a spinner or three dots, inline with a label or as an overlay over the region that is loading. |
| [Progress](https://docs.artisanpackui.dev/documentation/design-system/components/progress) | Linear progress: determinate, indeterminate or segmented into steps, with an optional label and value above the track. |
| [ProgressRadial](https://docs.artisanpackui.dev/documentation/design-system/components/progress-radial) | Circular progress with the value in the center, built from Progress: for a single headline percentage. |
| [Skeleton](https://docs.artisanpackui.dev/documentation/design-system/components/skeleton) | A placeholder shape that matches the layout while content loads: a block, a line of text or a circle. |
| [StreamableContent](https://docs.artisanpackui.dev/documentation/design-system/components/streamable-content) | Content that arrives over time, such as a generated summary, with waiting, streaming, done, error and stopped states. (Livewire only) |
| [EmptyState](https://docs.artisanpackui.dev/documentation/design-system/components/empty-state) | Explains why there's nothing here and what to do next: an icon tile, a title, a description and usually one primary action. |
| [ErrorState](https://docs.artisanpackui.dev/documentation/design-system/components/error-state) | Explains what failed, what's safe and how to recover, in place of content that couldn't load: an icon tile or a large status number, a title, a description, a reference code people can quote and recovery actions. |

## Overlays

| Component | Description |
|---|---|
| [Dialog](https://docs.artisanpackui.dev/documentation/design-system/components/dialog) | A modal window for a focused task or a confirmation. |
| [Drawer](https://docs.artisanpackui.dev/documentation/design-system/components/drawer) | A panel that slides in from an edge for filters, details or secondary tasks. |
| [Popover](https://docs.artisanpackui.dev/documentation/design-system/components/popover) | An anchored, non-modal panel with interactive content, for a short task tied to one control. |
| [Tooltip](https://docs.artisanpackui.dev/documentation/design-system/components/tooltip) | A short label shown on hover and keyboard focus. |
| [DropdownMenu](https://docs.artisanpackui.dev/documentation/design-system/components/dropdown-menu) | A list of actions or options anchored to a trigger button: action, checkbox and radio items, in groups with labels. |
| [Spotlight](https://docs.artisanpackui.dev/documentation/design-system/components/spotlight) | A command palette: search across pages, records and actions. |

## Navigation

| Component | Description |
|---|---|
| [Navbar](https://docs.artisanpackui.dev/documentation/design-system/components/navbar) | The top bar: a brand, primary links or a search, and account actions, as a full-width bar or an island. |
| [Menu](https://docs.artisanpackui.dev/documentation/design-system/components/menu) | A navigation list in a nav landmark: links with icons and badges, section titles, separators and collapsible sub-menus, with the current page marked. |
| [UserMenu](https://docs.artisanpackui.dev/documentation/design-system/components/user-menu) | The account menu: an avatar button that opens a DropdownMenu with the person's identity, a workspace switcher, a theme control, your items and Log out, which always comes last. |
| [Tabs](https://docs.artisanpackui.dev/documentation/design-system/components/tabs) | Switches between views of the same content: a tablist of triggers and one panel per tab. |
| [Steps](https://docs.artisanpackui.dev/documentation/design-system/components/steps) | Shows progress through a sequence: an ordered list of steps, each complete, current, upcoming or in error. |
| [Pagination](https://docs.artisanpackui.dev/documentation/design-system/components/pagination) | Moves between the pages of a long list: previous and next, the first and last pages, the pages around the current one, and an optional summary. |
| [Breadcrumbs](https://docs.artisanpackui.dev/documentation/design-system/components/breadcrumbs) | Shows where the current page sits in the hierarchy: a trail of links ending in the current page. |
| [GlobalBar](https://docs.artisanpackui.dev/documentation/design-system/components/global-bar) | A report's scope and filters in one card above the page header: site, date range, comparison, time zone, Copy link, and removable filter chips that fold into "+N more". Its state lives in the URL; a strip under it shows a report mode such as bots included. |
| [Outline](https://docs.artisanpackui.dev/documentation/design-system/components/outline) | An "On this page" outline for a long document: links to its sections, nested by heading level, with the section being read marked as the reader scrolls. A side panel, or collapsible for narrow widths. |

## Disclosure

| Component | Description |
|---|---|
| [Accordion](https://docs.artisanpackui.dev/documentation/design-system/components/accordion) | Stacked sections that expand and collapse: each item is a heading holding a button that shows or hides its panel. |
| [Collapse](https://docs.artisanpackui.dev/documentation/design-system/components/collapse) | A single disclosure: a button that shows and hides one region, such as advanced settings, or a read-more that clamps long text behind a fade. |

## Layout

| Component | Description |
|---|---|
| [AppShell](https://docs.artisanpackui.dev/documentation/design-system/components/app-shell) | The application frame: a sidebar and a main column (an optional top bar, then the content) as islands separated by a gutter. |
| [SettingsLayout](https://docs.artisanpackui.dev/documentation/design-system/components/settings-layout) | A settings page: navigation by task, the section's title and description, and a save bar that appears on the first change, counts the changes and the errors to fix, and asks before leaving with unsaved changes. |
| [SettingsSection](https://docs.artisanpackui.dev/documentation/design-system/components/settings-section) | One group of settings: its title, a Changed badge and what it does in a column beside its fields, dropping under them when narrow. |
| [ReportShell](https://docs.artisanpackui.dev/documentation/design-system/components/report-shell) | The frame for report pages: AppShell with a navigation packages add pages to, the GlobalBar and PageHeader slots, loading, refreshing, stale, empty and error states, and the page's Announcer; embedded in another admin, its navigation becomes links under the header. |
| [PageHeader](https://docs.artisanpackui.dev/documentation/design-system/components/page-header) | The title block at the top of a page: breadcrumbs, then the title with its description and meta beside the actions, then tabs. |
| [Card](https://docs.artisanpackui.dev/documentation/design-system/components/card) | The default container: a surface with an edge, plus optional media, header, body and footer parts. |
| [DashboardGrid](https://docs.artisanpackui.dev/documentation/design-system/components/dashboard-grid) | A dashboard people arrange: widgets on a grid, moved and resized with the mouse, touch or the keyboard and snapping to named sizes, with one layout stored for the widest grid. |
| [DashboardWidget](https://docs.artisanpackui.dev/documentation/design-system/components/dashboard-widget) | A widget's frame on a DashboardGrid: a header with its title and actions, a body, a footer, loading, empty and error states, and the edit tools. |
| [WidgetFrame](https://docs.artisanpackui.dev/documentation/design-system/components/widget-frame) | The frame every report widget shares: a header with its title, a scope line (site, range, comparison and a link to the full report) and a read-only filter line, compact and full sizes, and the loading, refreshing, stale, empty and error states at widget scale. |
| [Grid](https://docs.artisanpackui.dev/documentation/design-system/components/grid) | A layout primitive: its children in equal columns, with the gap from the space scale. |
| [Stack](https://docs.artisanpackui.dev/documentation/design-system/components/stack) | A layout primitive: its children in a column or a row, with the gap from the space scale, alignment and optional wrapping. |

## Media

| Component | Description |
|---|---|
| [ImageGallery](https://docs.artisanpackui.dev/documentation/design-system/components/image-gallery) | A grid of images that opens a lightbox: a dark dialog with the image, a counter and caption, previous and next buttons, thumbnails and arrow keys that follow the text direction. |
| [ImageLibrary](https://docs.artisanpackui.dev/documentation/design-system/components/image-library) | A media manager: search, switch between grid and list, select one or many assets, upload, and inspect an asset in a details panel with editable alt text. (Livewire only) |
| [Carousel](https://docs.artisanpackui.dev/documentation/design-system/components/carousel) | Scroll-snapped slides with previous and next buttons and position dots, on the carousel machine ImageSlider uses. |
| [ImageSlider](https://docs.artisanpackui.dev/documentation/design-system/components/image-slider) | One large image per view with a glass caption, a counter, previous and next buttons, dots and optional thumbnails, on the carousel machine. |

## Theme

| Component | Description |
|---|---|
| [ThemeToggle](https://docs.artisanpackui.dev/documentation/design-system/components/theme-toggle) | Lets people choose light, dark, high contrast or system. |
| [ThemePreview](https://docs.artisanpackui.dev/documentation/design-system/components/theme-preview) | Selectable cards that show a live miniature of each theme or preset: a radio group whose miniatures are drawn with the real tokens, by setting data-theme and data-preset on each miniature, so they stay accurate after a rebrand. (Livewire only) |

## Shared conventions

- **Colors and variants** are the same everywhere: `color` takes `primary`, `secondary`, `accent`, `neutral`, `success`, `warning`, `error` or `info`, and `variant` takes the component's variants, such as `solid`, `soft`, `outline`, `ghost` or `link`. See [Color](foundations/color.md).
- **Sizes** run `xs` to `xl` where a component has them. Sizes don't change with [density](foundations/spacing-and-density.md).
- **Form fields** share one anatomy: a label, the control, a hint and an error, all wired with `aria-describedby`. Attributes such as `name`, `required` and `autocomplete` go to the native control.
- **Icons** are names from the [icon registry](foundations/icons.md), or your own SVG in a slot.
- **Every part** can take extra classes through the `classes` prop. See [Component Markup](styling/component-markup.md).
- **Strings** the components render on their own (close buttons, "No results", screen-reader announcements) are props ending in `Label` (`closeLabel`, `emptyLabel`), so you can translate them.
