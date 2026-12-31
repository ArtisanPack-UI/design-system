# @artisanpack-ui/behavior

Shared interaction engine for ArtisanPack UI components: [Zag](https://zagjs.com) state machines for the hard widgets, [Floating UI](https://floating-ui.com) for positioning, and an adapter per stack ([D-015](../../contributing/decisions.md#d-015-the-behavior-engine-is-zag-with-floating-ui)).

> **Not published yet.** The first release is tracked in #81. Dialog and Combobox are proven (the Phase 3 spike, #32 to #35); DropdownMenu and the toast stack arrived with their pilots (#50, #51); the other engine widgets arrive with their components. The React and Vue adapters (#36) run the same definitions.

Part of the [ArtisanPack UI Design System](../../README.md).

## What's here

| Export                                      | What it is                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@artisanpack-ui/behavior`                  | The adapter interface (`createWidget`, `WidgetDefinition`), widget definitions (`dialog`, `combobox`, `dropdownMenu`, `toast`, `toastGroup`), the toaster (`createToaster`, `staticToastParts`), positioning (`position`, `toPlacement`, `zagPositioning`), morph support (`keepClientState`) and the drag-and-drop engine (`registerDragContext`, `registerDragItem`, `applyDragMove`, `configureDragAndDrop`, `revertDragItem`)                                                    |
| `@artisanpack-ui/behavior/alpine`           | The Alpine plugin: `apuiDialog`, `apuiCombobox`, `apuiDropdownMenu`, `apuiTabs`, `apuiAccordion`, `apuiCollapse`, `apuiDrawer`, `apuiPopover`, `apuiTooltip`, `apuiToaster`, `apuiToast` and the `x-apui:<part>` directive                                                                                                                                                                                                                   |
| `@artisanpack-ui/behavior/react`            | React hooks: `useDialog`, `useCombobox`, `useDropdownMenu`, `useTabs`, `useAccordion`, `useCollapse`, `useDrawer`, `usePopover`, `useTooltip`, `useToaster`, `useToast`, and drag and drop: `useDragContext`, `useDragItem`, `useDragItems`                                                                                                                                                                                                                                |
| `@artisanpack-ui/behavior/vue`              | Vue composables: `useDialog`, `useCombobox`, `useDropdownMenu`, `useTabs`, `useAccordion`, `useCollapse`, `useDrawer`, `usePopover`, `useTooltip`, `useToaster`, `useToast`, and drag and drop: `vDragContext`, `vDragItem`, `useDragContext`                                                                                                                                                                                                                                                            |
| `@artisanpack-ui/behavior/icons`            | The icon registry every stack resolves string icon names against: `resolveIcon`, `iconSvg`, `registerIcons` (trusted static SVG shapes only; anything else throws `UnsafeIconError`, see `isSafeIconBody`), with a default Lucide set ([D-017](../../contributing/decisions.md#d-017-icon-names-resolve-against-one-lucide-set-shipped-by-behavior))        |
| `@artisanpack-ui/behavior/icons.json`       | The default set as JSON (`icons/lucide.json`), which Livewire UI Components copies into PHP along with its license notice (`icons/LICENSE-lucide.txt`)                                                                                                                                                                                              |
| `@artisanpack-ui/behavior/alpine.global.js` | The same plugin as one classic script that registers itself on `alpine:init`, for pages without a bundler ([D-014](../../contributing/decisions.md#d-014-without-a-bundler-use-the-prebuilt-composer-asset-no-official-cdn-build-at-10)). About 63 KB gzipped with Dialog, Combobox, DropdownMenu and the toast stack; `ApuiBehavior.toast()` shows a toast |

Engine widgets only: Accordion and Collapse, DropdownMenu (the navigation Menu is links plus a disclosure per sub-menu, so it needs no widget), Combobox and Choices, Popover, Tooltip, Dialog, Modal and Drawer, Tabs, DatePicker, the Toast stack and Spotlight. Simple components stay native in each stack, Select included ([D-018](../../contributing/decisions.md#d-018-form-fields-share-one-anatomy-and-route-attributes-to-the-native-control)).

## Alpine and Livewire

```js
import Alpine from 'alpinejs';
import apuiBehavior from '@artisanpack-ui/behavior/alpine';

Alpine.plugin(apuiBehavior);
```

Without a bundler, load `alpine.global.js` before Livewire's script. A component is an `x-data` and its parts are `x-apui:<part>`, named after the machine's parts in kebab-case:

```blade
<div x-data="apuiDialog({ open: $wire.entangle('showDialog').live })">
    <button id="edit-trigger" x-apui:trigger>Edit profile</button>
    <template x-teleport="body">
        <div>
            <div id="edit-backdrop" x-apui:backdrop></div>
            <div id="edit-positioner" x-apui:positioner>
                <div id="edit-content" x-apui:content>
                    <h2 id="edit-title" x-apui:title>Edit profile</h2>
                    <button id="edit-close" x-apui:close-trigger>Cancel</button>
                </div>
            </div>
        </div>
    </template>
</div>
```

```blade
<div x-data="apuiCombobox({ value: $wire.entangle('country').live })">
    <label id="country-label" x-apui:label>Country</label>
    <div id="country-control" x-apui:control>
        <input id="country-input" x-apui:input>
        <button id="country-trigger" x-apui:trigger aria-label="Show countries">▾</button>
    </div>
    <div id="country-positioner" x-apui:positioner>
        <ul id="country-list" x-apui:content>
            @foreach ($countries as $code => $name)
                <li wire:key="country-{{ $code }}" x-apui:item="{ value: @js($code), label: @js($name) }">{{ $name }}</li>
            @endforeach
            <li id="country-empty" x-apui:empty>No countries match.</li>
        </ul>
    </div>
</div>
```

| Option           | Dialog                                                                                                            | Combobox                                                                                                                     | DropdownMenu                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `open` / `value` | Open state                                                                                                        | Value: a string, or an array with `multiple`                                                                                 | Open state                                                        |
| Events           | `open-change`                                                                                                     | `value-change`, `open-change`                                                                                                | `open-change`, `select`, `checked-change`                         |
| Other            | `role`, `modal`, `closeOnEscape`, `closeOnInteractOutside`, `preventScroll`, `trapFocus`, `restoreFocus`, `label` | `multiple`, `max`, `remote` + `search` + `debounce`, `allowCustom`, `allowCreate`, `loading`, `labels`, `invalid`, `required`, `placeholder`, `disabled`, `readOnly`, `name`, `translations`, `positioning` | `align`, `closeOnSelect`, `loopFocus`, `typeahead`, `positioning` |

`open` and `value` are plain Alpine state, so `$wire.entangle()` binds them to Livewire properties both ways. That's what `wire:model` on the Blade components compiles to. Events report changes the widget makes, like `onOpenChange` in React; setting the bound state doesn't fire them.

Combobox filters its items by label (ignoring case and accents) as you type. With `remote: true` it doesn't: typing updates the entangled `search`, the server renders the matching items, and the combobox picks them up from the morph. `x-apui:empty` shows when no item matches. It isn't a live region: the machine announces the result count ("3 results", "No results") itself, from `translations.resultsCount` and `translations.noResults`, which the Blade components pass through `__()`. An item's label defaults to the text of its `x-apui:item-text` part, so an indicator never ends up in it.

The combobox's field parts follow the form anatomy ([D-018](../../contributing/decisions.md#d-018-form-fields-share-one-anatomy-and-route-attributes-to-the-native-control)): Zag's `control` and `input` render as `data-part="box"` and `data-part="control"` (`repart()`), though the directives keep the machine's names (`x-apui:control` on the box, `x-apui:input` on the text input). Typing dispatches `search-change`; with `remote` it also sets `search` after `debounce` ms. With `multiple` the component exposes `chips` and `remove(value)` (Backspace in the empty input removes the last one and sets `status`, for a live region); with `allowCreate`, bind `x-apui:item="createOption"` and `createText` for the create option, which dispatches `create` when chosen. `itemHtml(label, description)` returns the label with the typed text in `<mark data-part="mark">`, escaped, and `emptyText` is the empty or loading text. Labels default to `COMBOBOX_LABELS` and take translations through `labels`. React and Vue get the same from `useCombobox` (`allowCreate`, `onCreate`, `max`, `loading`) plus the `highlight()` and `formatLabel()` helpers.

One element can carry several parts, of one widget or of two (a Tooltip on a DropdownMenu trigger). Their props are merged the way Zag's `mergeProps` does: event handlers all run, and for other attributes the part bound last wins. An element has only one `id`, though, so only one of the parts on a shared element can keep an authored id.

```blade
<div x-data="apuiDropdownMenu({ align: 'start' })">
    <button id="actions-trigger" x-apui:trigger>Options</button>
    <template x-teleport="body">
        <div id="actions-positioner" x-apui:positioner>
            <div id="actions-content" x-apui:content>
                <div id="actions-group" x-apui:item-group="{ id: 'listing' }">
                    <div id="actions-group-label" x-apui:item-group-label="{ htmlFor: 'listing' }">Listing</div>
                    <div wire:key="edit" x-apui:item="{ value: 'edit' }" wire:click="edit">
                        <span x-apui:item-text="{ value: 'edit' }">Edit</span>
                    </div>
                </div>
                <hr id="actions-separator" x-apui:separator>
                <div wire:key="grid" x-apui:option-item="{ type: 'checkbox', value: 'grid', checked: @js($showGrid) }" wire:click="$toggle('showGrid')">
                    <span x-apui:item-indicator="{ type: 'checkbox', value: 'grid', checked: @js($showGrid) }">✓</span>
                    <span x-apui:item-text="{ value: 'grid' }">Show grid</span>
                </div>
            </div>
        </div>
    </template>
</div>
```

A DropdownMenu's parts are scoped `dropdown-menu`, apart from the navigation Menu ([D-019](../../contributing/decisions.md#d-019-overlays-put-the-root-class-on-the-panel-keep-zags-part-names-and-render-in-place-for-the-gates)). Choosing an item clicks it, so `wire:click` runs from the keyboard too, and dispatches `select`. Checkbox and radio items dispatch `checked-change` from the item; their `checked` stays the page's to set. The machine names items `<id>/<value>`, so items are keyed by `wire:key`; groups and their labels keep their ids.

```blade
<div id="account" x-data="apuiTabs({ value: $wire.entangle('section'), activationMode: 'automatic' })" x-apui:root>
    <div id="account-list" x-apui:list>
        <button id="account-trigger-profile" x-apui:trigger="{ value: 'profile' }">Profile</button>
        <button id="account-trigger-billing" x-apui:trigger="{ value: 'billing', disabled: true }">Billing</button>
    </div>
    <div id="account-content-profile" x-apui:content="{ value: 'profile' }">…</div>
    <div id="account-content-billing" x-apui:content="{ value: 'billing' }">…</div>
</div>
```

Tabs (#56) keep Zag's parts and scope (`tabs`); the spec's panel is the `content` part. Triggers and panels are named per value, so their authored ids are kept per value. `value` is plain state, entangled with Livewire, and a selection dispatches `value-change`; with no value, the first enabled tab is selected. The arrow keys follow `orientation` and the direction the root computes to, so ArrowLeft moves to the next tab in RTL. `activationMode: 'manual'` moves focus only, and Enter or Space selects.

```blade
<div id="faq" x-data="apuiAccordion({ value: $wire.entangle('open') })" x-apui:root class="apui-accordion">
    <div id="faq-item-live" x-apui:item="{ value: 'live' }">
        <h3 data-scope="accordion" data-part="title">
            <button id="faq-trigger-live" x-apui:item-trigger="{ value: 'live' }">
                How long does a listing stay live?
                <span x-apui:item-indicator="{ value: 'live' }">…</span>
            </button>
        </h3>
        <div id="faq-content-live" x-apui:item-content="{ value: 'live' }">…</div>
    </div>
</div>

<div id="advanced" x-data="apuiCollapse({ open: $wire.entangle('advanced') })" x-apui:root class="apui-collapse">
    <button id="advanced-trigger" x-apui:trigger>Advanced settings <span x-apui:indicator>…</span></button>
    <div id="advanced-content" x-apui:content>…</div>
</div>
```

Accordion and Collapse (#58) run Zag's accordion and collapsible machines. The directives keep the machines' names, but the parts render the spec's: the accordion's `item-trigger`, `item-indicator` and `item-content` are `trigger`, `chevron` and `content` (`ACCORDION_PARTS`), and the collapsible's parts are scoped `collapse`, its `indicator` rendered as `icon` (`COLLAPSE_PARTS`). The accordion's `value` is the open items; one opens at a time unless `multiple`, and `collapsible: false` keeps the open one open. A single accordion entangled with a string (or null) writes back a string. ArrowDown and ArrowUp move between triggers. A collapse's `open` is plain state; `variant: 'read-more'` passes the machine `collapsedHeight` (`--apui-collapse-clamp-height`, 64px), so the closed region stays rendered, clamped and readable. They dispatch `value-change` and `open-change`; React and Vue use `useAccordion` and `useCollapse`.

```blade
<div x-data="apuiToaster({ label: @js(__('Notifications')) })" wire:ignore>
    <div x-apui:group>
        <template x-for="(entry, index) in toasts" :key="entry.id">
            <div x-data="apuiToast(entry, index)" x-apui:root class="apui-toast">
                <span x-apui:icon x-html="icon"></span>
                <p x-apui:title x-text="entry.title"></p>
                <p x-apui:description x-text="entry.description"></p>
                <button x-apui:close-trigger>×</button>
            </div>
        </template>
    </div>
</div>
```

The toaster renders the page's toasts, newest first. A `toast` browser event adds one, so a Livewire component calls `$this->dispatch('toast', title: __('Saved'), color: 'success')`; `ApuiBehavior.toast({ … })` does the same from JavaScript, and `toasts: [...]` shows ones flashed to the session. The region is client-rendered, so keep it `wire:ignore`, outside the morph. Toast options are the same in every stack: `title`, `description`, `color` (`error` is an alert), `variant`, `surface`, `icon`, `duration` (0 keeps it), `action: { label, onClick }` (keeps it too) and `hideClose`.

```blade
<div x-data="apuiSpotlight({ id: 'palette', shortcut: 'mod+k', url: '/spotlight' })">
    <button id="palette-trigger" x-apui:trigger>Search</button>
    <template x-teleport="body">
        <div>
            <div id="palette-backdrop" x-apui:backdrop></div>
            <div id="palette-positioner" x-apui:positioner>
                <div id="palette-content" x-apui:content class="apui-spotlight">
                    <div id="palette-search" x-apui:search>
                        <input id="palette-query" x-apui:query aria-label="Search">
                        <button id="palette-close" x-apui:close-trigger aria-label="Close">Esc</button>
                    </div>
                    <div id="palette-results" x-apui:results aria-label="Search">
                        <div id="palette-pages" x-apui:item-group="{ id: 'pages' }">
                            <div id="palette-pages-label" x-apui:item-group-label="{ htmlFor: 'pages' }">Pages</div>
                            <a href="/reports" wire:key="reports" x-apui:item="{ value: 'reports', label: 'Reports', keywords: ['analytics'] }">
                                <span x-apui:item-text>Reports</span>
                            </a>
                        </div>
                        <div id="palette-empty" x-apui:empty>No results.</div>
                        <div id="palette-loading" x-apui:loading hidden>Searching…</div>
                    </div>
                </div>
            </div>
        </div>
    </template>
</div>
```

Spotlight (#57) composes two machines instead of adding one: the dialog is the overlay and the combobox is the search, its listbox always open while the dialog is. Both scope their parts `spotlight`; their names collide (each has a `trigger`, `positioner` and `content`), so the dialog keeps Zag's and the combobox's take the spec's: `search` (Zag's control), `query` (input) and `results` (content). Items are filtered by every word of the query against their label, description and keywords; the active result is `aria-activedescendant` and `aria-selected`. The global shortcut (`mod+k`: ⌘K on Apple platforms, Ctrl+K elsewhere) toggles it. Choosing an item dispatches `select` (`{ value, item }`) and closes it, following a link item; typing dispatches `search-change`. With `remote` the server filters; with `url` the component fetches JSON for `?search=…` and renders it through `clientGroups('remote')` in an `x-for`, as it does recent choices (`clientGroups('recent')`, kept in `localStorage`). React and Vue use `useSpotlight({ groups, … })`, which returns the visible `groups` and a `get<Part>Props()` per part.

```blade
<span id="edit-tip" x-data="apuiTooltip({ placement: 'top' })" style="display: contents">
    <button id="edit" x-apui:trigger aria-label="Edit">…</button>
    <div id="edit-tip-positioner" x-apui:positioner>
        <div id="edit-tip-content" x-apui:content class="apui-tooltip">
            <span id="edit-tip-arrow" x-apui:arrow></span>Edit
        </div>
    </div>
</span>
```

Drawer, Popover and Tooltip (#58, #59). `apuiDrawer` is `apuiDialog` with its parts scoped `drawer` (`rescope()`, as DropdownMenu does); the side is the panel's CSS. `apuiPopover` runs Zag's popover machine: a non-modal `role=dialog` that moves focus in, returns it to the trigger and closes on Escape or an outside click. `apuiTooltip` runs Zag's tooltip machine: it shows on hover after `delay` (400ms) and at once on keyboard focus, describes the trigger with `aria-describedby`, stays while the pointer is on it (`interactive`, WCAG 1.4.13) and closes on Escape; one shows at a time. The trigger is the author's own control. Without `open` a tooltip keeps its own state; with it, it shows exactly that (a forced tooltip), and `bound: true` makes an entangled `open` take its changes. Both take a logical `placement` (`start` and `end` follow the text direction) and write it on the panel as `data-placement`; the machine writes the side it settled on as `data-side`. The stylesheet draws the arrow on a box-less `arrow` part, so the machine's inline arrow position never shows, and the gap leaves room for it (`POPOVER_GUTTER`, `TOOLTIP_GUTTER`). React and Vue use `useDrawer`, `usePopover` and `useTooltip`.

### DatePicker

`apuiDatePicker` (`useDatePicker` in React and Vue) is DatePicker and, with `time`, DateTime (#55), on Zag's date-picker machine. `value` is an ISO string (`2026-11-12`, `2026-11-12T11:00` in time mode) or an array of two with `mode: 'range'`, so `$wire.entangle()` binds it like any value; `open` is plain state too. The month (`table`, `table-row`, `table-cell`, `table-cell-trigger`) renders from the component's `weeks` and `weekDays` with `x-for`, so keep the positioner `wire:ignore`: its client-rendered cells keep the machine's ids, and the adapter doesn't ask them for server ids. The field's parts follow the shared anatomy: Zag's `control` and `input` are `x-apui:box` and `x-apui:control` (`DATE_PICKER_PARTS`). The time list (`x-apui:time-list`, `x-apui:time-option="{ value: '11:00' }"`) is a listbox the definition adds on top of the machine. Options: `mode`, `time`, `step`, `locale` (Intl month and weekday names), `timeZone`, `min`, `max`, `disabledDates`, `weekStartsOn`, `format` (`dd.MM.yyyy`; the locale's numeric pattern by default), `disabled`, `readOnly`, `required`, `invalid`, `placeholder`, `labels` (`trigger`, `previous`, `next`, `calendar`) and `timeLabel`. Arrow keys follow the text direction.

### Rules for Livewire

These came out of running the spike on Livewire 3.7 and 4.4 ([D-015](../../contributing/decisions.md#d-015-the-behavior-engine-is-zag-with-floating-ui)):

1. **Every part needs a stable, server-rendered `id`.** Livewire keys elements by `wire:key`, then `id`. A part without one gets an id from the machine, the keys stop matching, and the morph replaces the element, leaving the focus trap and listeners on a detached node. The adapter keeps author ids (it passes them to the machine) and warns in the console about parts without one. The Blade components render ids for every part.
2. **Items need `wire:key`**, as any Livewire list does.
3. **Load the adapter before Livewire.** It registers on `alpine:init` and hooks Livewire's morph then.

What the adapter handles for you:

- **Morphing.** The machine owns every attribute it writes on a part. A re-render resets them to the server's HTML, and the widget writes them back before the next paint. State the machine writes outside part props (`aria-hidden` on the page behind a modal, a layer's `pointer-events`) is carried through the morph by `keepClientState`, which the plugin hooks into Livewire's `morph.updating`. For another morph library, call `ApuiBehavior.keepClientState(el, toEl)` (or import it) before each element is patched.
- **`wire:navigate`.** Alpine destroys the old page's components, which stops each machine and runs its cleanups: the focus trap, scroll lock, `aria-hidden` and listeners all go. Zag installs one set of focus-modality listeners per window on first use and keeps them, which is expected.

## Form editors (not Zag)

Signature, RichTextEditor and CodeEditor (#53) have no machine to coordinate, so they ship as plain helpers from `@artisanpack-ui/behavior` that every stack drives the same way: `SignaturePad` (pointer drawing, undo, clear, typed and uploaded signatures as one PNG data URL), `RichTextSurface` with `resolveToolbar`, `sanitizeRichText`, `htmlToMarkdown` and `markdownToHtml` (the built-in contentEditable engine), `codeEditorKeydown` with `caretPosition`, `gutterLines` and `severityByLine` (Tab indents; Escape, then Tab, leaves), and `rovingKeydown` for their toolbars and tabs (arrows follow the text direction). The Alpine plugin registers `apuiSignature`, `apuiRichTextEditor` (TinyMCE inline under the design-system toolbar when the page loads it, else the built-in engine) and `apuiCodeEditor`; React and Vue components use the helpers directly. The helpers and the Alpine components take the built-in strings as one `translations` object (`definedLabels` drops unset ones); the components expose them as one `*Label` prop per string (D-019).

## Data-display helpers (not Zag)

Sparkline and Diff (#61, D-038) draw from plain functions in `src/data`, so no stack needs a chart or diff library: `sparklineGeometry` (the line, area and bar paths for a series in a box) and `sparklineLabel` (its text alternative), and `diffText`, `splitRows` and `wordDiff` (line hunks with context, side-by-side rows, word-level changes). React and Vue call them while rendering. Livewire renders on the server with PHP ports in livewire-ui-components (`Support\SparklineGeometry`, `Support\DiffBuilder`) that use the same formulas and tie-breaking and are tested against the same expectations, so `wire:poll` redraws them and all three stacks match pixel for pixel.

Chart (#63, D-045, D-046) draws from `chartGeometry` in `src/data/chart.ts`: nice-number ticks, the bar, line and area paths, donut arcs, the legend, the labeled value and the table rows, checked against `test/fixtures/chart-vectors.json`, which Livewire's `Support\ChartGeometry` port reads too. `attachChartTooltip(root)` (`src/data/chart-tooltip.ts`) is the one tooltip controller every stack attaches; it listens on the chart root for hover and focus on the marks, so a Livewire morph doesn't break it. The Alpine plugin registers `apuiChart`.

The 1.1 additions (#164 to #168, D-064) only add geometry fields when they're used, so charts without them, and the shared vectors, are unchanged: a series marked `comparison: true` (dashed, with tooltip `rows` and `chartChange`), `annotations`, `gaps`, `processing`, `anomalies` and `expected` (the marker row, bands and the dotted tail), `orientation: 'horizontal'` with `limit` and `other` (HTML `rows`, not SVG, so they mirror in RTL), and `type: 'heatmap'` (cells on five ramp steps, `rowLabels` and a `scale`). `CHART_STRINGS` and the `strings` option translate them. The controller also renders `data-tooltip-rows`, anchors HTML marks on their own box, makes annotation and unusual-day markers buttons that dispatch `annotation-select` and `anomaly-select`, and moves a heatmap's single tab stop with the arrows, Home, End and clicks. The controller doesn't make markup focusable: a renderer gives each annotation and unusual-day marker `role="button"`, `tabindex="0"`, an `aria-label` and a 24-unit `hit` circle, gives each mark `tabindex="0"` (in a heatmap, only the first cell, the rest `-1`), and puts `data-ids` as a JSON list. `test/chart-markup.ts` is the reference.

A long x axis keeps only the labels that fit (#188, D-087): `chartLabelSpacing` estimates the longest label's width (`CHART_LABEL_CHAR_WIDTH` per character plus `CHART_LABEL_GAP`) against the distance between categories, and `categories` keeps every nth from the first, and always the last. A kept label too close to the last label to fit beside it is skipped, so a 30-day bar chart labelled every 4th day shows 25 Nov and then 30 Nov, not 29 Nov. `labelEvery` sets n instead. Marks, points, tooltips and the table keep every category. Without `labelEvery`, axes whose labels fit are unchanged, so the earlier shared vectors are too; with it, any axis is thinned to every nth label.

FunnelChart (#167, D-065) draws from `funnelGeometry` in `src/data/funnel.ts`: step and from-start conversion, who dropped off, the stepped bars' heights and lost caps, the step rows' continued and drop-off sizes, small-multiple groups, the coverage marker and the table, with `FUNNEL_CHART_STRINGS` for translation. It is HTML with real buttons, so it needs no controller.

Patterns, direct labels and interactive marks (#170, D-069) and a bar chart's threshold and band (#169, D-070) follow the same rule: `patterns`, `directLabels`, `dimension` with `selected`, `threshold` and `band` add `patterns`, `pattern` on marks, areas and legend items, `directLabels`, `dimension`, `category`, `pressed` and `tabIndex` on marks and rows, `threshold` and `band` only when set. A renderer draws each listed pattern in the plot's `defs` with an id unique per chart and a `patternFill` path over each patterned mark or area. With `dimension`, it gives the root `data-dimension`, and each mark or row with a `category` gets `role="button"`, `data-category`, `aria-pressed` and the geometry's `tabIndex`. The controller then moves that one tab stop with the arrows, Home and End, and a click, Enter or Space dispatches `mark-select` with `{ dimension, value, index, series }`.

GeoMap (#171, D-071) draws from `geoMapGeometry` in `src/data/geo.ts`, with the built-in `GEO_WORLD_TILES` and `GEO_US_TILES` layouts. `attachGeoMap(root)` (`src/data/geo-map.ts`, Alpine `apuiGeoMap`) shows each tile's tooltip, moves the one tab stop across the grid and dispatches `tile-select`. `formatNumber`, `formatDelta` and `formatShare` (`src/data/number.ts`, #172, D-067) format every report number; `test/fixtures/number-vectors.json` holds the expectations Livewire's port checks. `attachStatLive(root)` (`src/data/stat-live.ts`, Alpine `apuiStat`, #173, D-068) crossfades a live Stat value without shifting its row.

Calendar (#64, D-047) builds its month, week, day and agenda views with `calendarModel()` in `src/data/calendar.ts` on `@internationalized/date`; `calendarGridKeydown` moves focus through the grid following the text direction. Livewire's `Support\CalendarModel` ports it with the same ICU skeletons. The Alpine plugin registers `apuiCalendar`, which only adds the keyboard.

Code, Clipboard and Kbd (#65, D-050) share `src/data/code.ts` (`codeLines`, `codeHighlights`, `codeLabel`), `src/data/kbd.ts` (`kbdKeys`, the symbol names) and the copy helper in `src/widgets/clipboard.ts` (`createClipboard`, `writeClipboard` with an `execCommand` fallback, idle → copied or failed → idle after `timeout`). The Alpine plugin registers `apuiClipboard` and `apuiKbd`; React and Vue use `useClipboard` and `useApplePlatform`.

Markdown (#65) renders through `renderMarkdown` in `src/data/markdown.ts`: `marked` tokenizes GitHub-flavored Markdown and a serializer writes the HTML league/commonmark writes in Livewire (`Support\Markdown\MarkdownRenderer`: GFM, `html_input` escape, `allow_unsafe_links` off), byte for byte on the shared vectors in `test/fixtures/markdown-vectors.json`, which both test suites read. Raw HTML is escaped, or with `sanitize: false` filtered by `filterMarkdownHtml` to formatting tags with safe attributes (no DOM needed, so it runs on a server); links and images follow the SafeUrl rules (`markdownLinkUrl`, `markdownImageUrl`), and images, raw `<img>` included, take only PNG, GIF, JPEG and WebP `data:` URLs. Like commonmark's `max_nesting_level` and `max_delimiters_per_line`, blocks nest at most `MARKDOWN_MAX_NESTING` (100) deep and an inline container keeps at most `MARKDOWN_MAX_DELIMITERS` (500) emphasis delimiter runs, so untrusted source can't exhaust the stack. The Alpine plugin registers `apuiMarkdown` for Livewire's plain-form editor: it holds the source both Textareas bind to and renders the draft for the Preview and Split panels. Task items are labelled, disabled checkboxes and table alignment is `data-align`. Named character references outside a short list are kept as written rather than decoded: the browser renders them as commonmark's decoded output reads.

Markdown's formatting toolbar (#157, [D-058](../../contributing/decisions.md#d-058-markdowns-toolbar-runs-on-one-engine-in-behavior-and-its-shortcuts-belong-to-the-instance)) runs on `src/form/markdown-toolbar.ts`. `markdownEdit` works out the edit a command makes to the text and its selection (headings, lists, the checklist and quotes per line; bold, italic and code around the selection; a link with its URL selected), and `runMarkdownCommand` applies it through the browser's `insertText`, so Undo works and the Textarea fires `input` as typing would. Shortcuts are spelled like Spotlight's; `resolveMarkdownShortcuts` merges an instance's changes over `MARKDOWN_TOOLBAR_SHORTCUTS`, and `matchesMarkdownShortcut` matches modifiers exactly, falls back to the physical key when Alt or Shift changes the character, and ignores AltGr. `markdownEditorKeydown` and `markdownToolbarKeydown` handle the source's and the toolbar's keys (roving focus, Escape back to the text, Alt+Shift+T to the toolbar), stopping a handled key so a page-wide ⌘K doesn't fire too. `linkMarkdownScroll` scrolls split mode's source and preview together, both ways. `apuiMarkdown` wires all of it for Livewire with `run()`, `editorKeydown()` and `toolbarKeydown()`, whether or not the source is bound with `wire:model`.

SaveStatus (#156, [D-059](../../contributing/decisions.md#d-059-savestatus-announces-what-changed-not-every-save)) runs on `src/widgets/save-status.ts`: `saveStatusLabel` is the visible text for a state ("Saved 2 minutes ago" through `Intl.RelativeTimeFormat`, "Offline · 3 changes waiting"), `SAVE_STATUS_ICONS` its icon, and `createSaveStatusAnnouncer` decides what is said. With `announceFrom` (the root, or a getter) each message goes to the page's Announcer as a bubbling `announce` event, and `onMessage` fills the component's own `role=status` region only when no Announcer heard it (D-073's fallback rule; React and Vue dispatch from `window`). `idle` and `saving` are never announced; other states are when their message (`saveStatusMessage`, which leaves out the time and the queued count) differs from the last one said, at most once per `throttle` (2000ms), and the region empties after 5 seconds. The state a component starts in is `assume`d, not announced. The Alpine plugin registers `apuiSaveStatus`, which reads the state from the root's `data-state`, `data-saved-at`, `data-queued` and `data-message`, so a Livewire re-render drives it, and `set()` writes them from script; React and Vue use `useSaveStatus`.

LiveIndicator (#179, [D-078](../../contributing/decisions.md#d-078-liveindicator-says-whether-a-view-is-live-and-how-old-its-numbers-are)) runs on `src/widgets/live-indicator.ts`: `liveIndicatorLabel` is the visible text for a state, with `liveIndicatorTime`'s short relative time ("Live · updated 3s ago", `Intl.RelativeTimeFormat` narrow), and `createLiveIndicatorAnnouncer` decides what a change says: each pause, failure ("Retrying in 10 seconds." from `retryIn`) and resume once; `hidden`, `updating` and the ticking time never, and `hidden` doesn't count as a change. It owns no live region: `attachLiveIndicator(root)` reads the state from the root's `data-state`, `data-updated-at` and `data-retry-in`, writes the label's text, keeps the time current (every second under a minute, every 30 seconds after) and dispatches the bubbling `announce` event for the page's Announcer (D-073). The Alpine plugin registers `apuiLiveIndicator` (with `set()`); React and Vue use `useLiveIndicator(ref, options)`.

Announcer (#175, [D-073](../../contributing/decisions.md#d-073-one-announcer-per-page-fed-by-events)) runs on `src/widgets/announcer.ts`: `attachAnnouncer(root, { delay, throttle, clearAfter, listen })` speaks into the root's `polite` and `assertive` region parts. Anything on the page asks it to speak with a bubbling `announce` event, `{ message, politeness? }` (`announceFrom(target, message)` dispatches one, and returns `true` when an announcer heard it: the announcer calls `preventDefault()` on the cancelable event); it listens on `window`, so teleported panels and Livewire's `dispatch()` reach it, and with two announcers the first attached reads each event once. Messages within `delay` (150ms) are read as one utterance, each once; an identical message later is read again (the region empties first); the region empties after `clearAfter` (7s). The Alpine plugin registers `apuiAnnouncer`; React and Vue use `useAnnouncer(ref, options)`, which returns `announce`.

EventLog (#180, [D-079](../../contributing/decisions.md#d-079-eventlog-is-a-batched-capped-list-that-holds-still-while-you-read-it)) runs on `src/data/event-log.ts`: `createEventLog` holds the rows, the waiting queue, the rate (one-second buckets over the last minute) and the pause reasons (`user`, `pointer`, `focus`), with no DOM. `seed()` shows the first rows as rendered (never grouped or counted toward the rate, shown even when paused); new events reach the rows at most once per `interval` (1000 ms), newest first, capped at `cap` (50), marked new for `highlight` ms; over `groupAbove` (60) events a minute, repeats with the same key within `groupWindow` (10 s) become one group row that keeps gathering, and a row already shown is never rewritten. Ids are taken once (never twice while shown or waiting), so a stack can pass the whole latest list; events dated more than five minutes ahead are dropped, and one push works through at most its newest `cap × 20` events. `attachEventLog(root)` (`src/widgets/event-log.ts`) renders the rows into the shell as text, takes over server-rendered rows by `data-id`, pauses while the pointer is over the list or the new-events button, wires the Pause and "N new events · Show" buttons (focus goes to the Pause button), takes `event-log-push` window events (`{ entries, id? }`) and fires `paused-change`. The list is never a live region. The Alpine plugin registers `apuiEventLog` (`paused` for `x-modelable`); React and Vue use `useEventLog(ref, options)`, which keeps strings, limits and `paused` in step without reattaching. `groupTimelineSessions` (`src/data/timeline-sessions.ts`, D-080) builds Timeline's `days` from a flat list of sessions. Livewire UI Components ports both to PHP with the same rules.

ReportShell (#177, [D-075](../../contributing/decisions.md#d-075-reportshell-is-appshell-plus-a-page-registry-the-report-slots-and-the-pages-states)) orders its registry with `src/data/report-pages.ts`: `sortReportPages` (group as `groups` lists them, ungrouped first; then `order`, default 100; then label in the locale), `groupReportPages` (section groups plus the `utility` pages apart), `currentReportPage` (an id, a path, or the longest href under the path) and `reportPageCredit` ("Provided by {package}"). A later registration of an id replaces an earlier one; `hidden` pages are left out. Livewire UI Components ports them to PHP with the same names.

Outline (#155, [D-060](../../contributing/decisions.md#d-060-outline-reads-headings-in-the-browser-and-marks-the-section-being-read)) runs on `src/widgets/outline.ts`. `outlineFromHeadings` reads a container's headings between two levels, giving one without an id an id from its text (`outlineSlug`, unique in the document) and skipping ones that aren't rendered, ones inside an Outline and ones marked `data-outline-ignore`, with an optional `idPrefix`; `outlineItems` cleans a list passed in, and `outlineTree` nests either by level. `createOutlineSpy` hears every scroll in the document and follows the element that scrolls the headings (`outlineScrollParent`: the window or a pane with more to show), finding re-rendered headings again, and reports the current section through `outlineCurrent`: the last heading past the reading line, or the last one in view at the end. `outlineJump` scrolls to a heading (and only a heading) (instantly under reduced motion), pushes its id onto the history and focuses it; the spy's `hold()` keeps the clicked section current while that scroll runs. The Alpine plugin registers `apuiOutline`, which follows a server-rendered list or builds one from `target` with `outlineListElement` and builds it again when the content changes; React and Vue use `useOutline`.

FilterChip (#154, [D-061](../../contributing/decisions.md#d-061-filterchip-owns-a-popover-panel-and-grows-to-44px-in-comfortable-density)) runs on Popover's machine plus `src/widgets/filter-chip.ts`. `filterChipSummary` turns a value (one string or a list) into what the chip shows: whether it's active, the first `maxValues` (2) values joined, and the count of the rest as shown ("+2") and as heard ("and 2 more"); `filterChipClearLabel` names the clear button ("Clear Label filter"), and `filterChipParts` builds the chip's part props on a popover's API for React and Vue: the trigger in the chip's scope with `data-active`, the panel labelled by the chip's label, and a clear button that calls `onClear` and focuses the trigger. The Alpine plugin registers `apuiFilterChip`: `apuiPopover` with the trigger kept in the chip's scope, the panel named by the label, and an `x-apui:clear` part that dispatches a bubbling `clear` event and returns focus to the trigger through a Livewire re-render. React and Vue use `useFilterChip`.

GlobalBar (#176, D-074) keeps the report's state in the URL through `src/data/report-state.ts`: `parseReportState` and `serializeReportState` are the contract (site, range or from/to, tz, cmp or cmp_from/cmp_to, repeatable `f=dimension:operator:value`, `view.*`, other parameters kept), with `resolveReportRange`, `reportToday`, `comparisonRange`, the filter helpers (`addReportFilter`, `removeReportFilter`, `clearReportFilters`, `toggleReportFilter` for click-to-filter), the dimension registry helpers (`mergeReportDimensions`, `groupReportDimensions`), the text (`describeReportFilter`, `reportChangeAnnouncement`, `truncateReportValue`, `REPORT_STATE_STRINGS`) and `pushReportState`, one history entry per committed change. `attachGlobalBar(root)` (`src/widgets/global-bar.ts`; Alpine `apuiGlobalBar`, React and Vue `useGlobalBar`) folds the chips that would wrap into "+N more" and keeps it right on resize and re-render, copies the link (or opens the link panel with the URL selected), moves focus after a removal, rings a chip added with `markAdded(key)`, and dispatches the bubbling `announce` event for the page's Announcer instead of owning a live region (the mode strip's text is announced once when it appears or changes). Copy link fires a bubbling `link-copy` event, `{ url, copied }`. A teleported more Popover is found through the more trigger's `aria-controls`.

TruncateMiddle (#182, [D-083](../../contributing/decisions.md#d-083-truncatemiddle-cuts-in-css-from-a-split-the-helpers-make-and-names-the-whole-value-once)) splits a value with `truncateMiddleParts` (`src/data/truncate-middle.ts`) into a start the CSS ellipsizes and an end it keeps (a path's last segment, or a title's last words), joined always the value, on whole graphemes; `truncateMiddle(value, max)` is the fixed-length cut for places without layout. `attachTruncateMiddle(root)` (`src/widgets/truncate-middle.ts`; Alpine `apuiTruncateMiddle`, React and Vue `useTruncateMiddle`) measures with a ResizeObserver and a MutationObserver, sets `data-truncated` and dispatches `truncated-change`, shows the whole value in an aria-hidden `.apui-tooltip` part on hover and keyboard focus (never as a description: the hidden label is the name), and gives the root a tab stop only while it's cut outside a control. Text is written with `textContent`.

ConditionBuilder (#183, [D-084](../../contributing/decisions.md#d-084-conditionbuilder-rows-come-from-the-registry-and-the-server-never-trusts-them)) edits `{ id, property, operator, value }` rows with `src/data/conditions.ts`: `conditionProperties` (filterable only), `conditionOperators` and `conditionValueControl` by type, `addCondition`, `removeCondition` and `updateCondition` within `min` and `max`, `sanitizeConditions` and `validateConditions` for untrusted input, and the text (`describeCondition`, `conditionRowLabel`, `conditionRemoveLabel`, `CONDITION_STRINGS`). `attachConditionBuilder(root)` (`src/widgets/condition-builder.ts`) follows the rendered rows: after Add it focuses the new row's property, after a removal the next row's first control, else Add, or the previous row while Add is hidden or disabled, and announces both through the bubbling `announce` event. Alpine `apuiConditionBuilder` holds the rows (entangle them with `wire:model`) and dispatches `value-change`; React and Vue use `useConditionBuilder`. Livewire UI Components ports the condition helpers and `truncateMiddleParts` to PHP with the same names.

SettingsLayout (#184, [D-085](../../contributing/decisions.md#d-085-settingslayout-saves-a-section-at-a-time-from-one-save-bar-that-guards-leaving)) builds its save bar's line, the error summary's title and the leave confirmation's text with `src/data/settings-layout.ts`. `attachSettingsLayout(root)` (`src/widgets/settings-layout.ts`; Alpine `apuiSettingsLayout`, React and Vue `useSettingsLayout`) reads the bar's `data-state`, `data-changes` and `data-errors`, announces the bar once when it appears, and while dirty holds links that leave the page and `livewire:navigate` until Stay, Discard and leave, or Save and leave in the leave confirmation. A reload or tab close gets only the browser's own prompt, which offers neither choice.

Email (#185, [D-086](../../contributing/decisions.md#d-086-email-templates-render-from-one-document-in-fixed-colours-to-an-html-part-and-a-plain-text-part)): `renderEmailHtml` and `renderEmailText` (`src/data/email.ts`) write a report email's HTML and plain-text parts from one document, in fixed colours from `@artisanpack-ui/tokens/email`; `emailUnsubscribeHeaders` adds `List-Unsubscribe`, and the one-click `List-Unsubscribe-Post` header only when it's given an `https:` address (a `mailto:` alone gets no one-click header).

## Theme choice (not Zag)

ThemeToggle (#65) runs on plain helpers in `src/theme.ts`, exported from the package root. A choice is `light`, `dark`, `high-contrast` or `system`; `applyTheme(choice)` sets `data-theme` on `<html>` (the attribute the tokens switch on) to the theme it resolves to, stores the choice in localStorage (`apui-theme`; every read and write is guarded, so blocked storage falls back to the default) and tells the other toggles on the page. `watchTheme` hears those, other tabs' stored choices and the OS scheme, so `system` follows `prefers-color-scheme` live. `themeScript()` is the blocking snippet for `<head>` that applies the stored choice before first paint; Livewire UI Components prints the same bytes with `@apuiThemeScript` (`Support\ThemeScript`). `themeToggleKey` maps the segmented radio group's keys, following the text direction. The Alpine plugin registers `apuiThemeToggle`; React and Vue call the helpers directly.

## Drag and drop (not Zag)

One engine for every stack ([D-057](../../contributing/decisions.md#d-057-drag-and-drop-runs-on-one-engine-in-behavior-controlled-in-react-and-vue)): pointer, touch and keyboard moves within a list and between the lists of a group, a drop indicator, edge auto-scroll, and live-region announcements, all following RTL. Livewire Drag and Drop's `x-drag-context` and `x-drag-item` move onto it as its Alpine adapter in livewire-drag-and-drop#23. React and Vue contexts are **controlled** by default: the engine never moves a node, it reports the move and the framework renders it. Passing `controlled: false` opts out, and then the engine moves items in the DOM as it does for Livewire, which only suits markup the framework doesn't re-render.

```tsx
// React: each list applies the moves that land in it (drag:end fires on both lists of a move).
function List({ id, label, cards, setLists }) {
  const list = useDragContext({
    id, group: 'board', label,
    onDragEnd: (detail) => detail.toContext === id && setLists((current) => applyDragMove(current, detail)),
  });
  const item = useDragItems();
  return (
    <ul {...list}>
      {cards.map((card) => <li key={card.id} {...item(card.id, { label: card.title })}>{card.title}</li>)}
    </ul>
  );
}

const [lists, setLists] = useState({ todo, done });
<List id="todo" label="To do" cards={lists.todo} setLists={setLists} />
<List id="done" label="Done" cards={lists.done} setLists={setLists} />
```

```vue
<!-- Vue: the same, with the directives in a v-for over the lists. -->
<ul v-for="(cards, id) in lists" :key="id"
    v-drag-context="{ id, group: 'board', label: labels[id] }"
    @drag:end="$event.detail.toContext === id && (lists = applyDragMove(lists, $event.detail))">
  <li v-for="card in cards" :key="card.id" v-drag-item="card.id" :data-drag-label="card.title">{{ card.title }}</li>
</ul>
```

| Event         | When                                                                                     | Detail beyond `moveId`, `itemId`, `group`, `fromContext`, `fromIndex`  |
| ------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `drag:start`  | A drag starts; `preventDefault()` refuses it                                             |                                                                        |
| `drag:over`   | The target changes                                                                       | `toContext`, `toIndex`, `allowed`                                      |
| `drag:drop`   | Before the move is committed; `detail.reject(message)` refuses it with an announcement   | `toContext`, `toIndex`, `fromOrderedIds`, `toOrderedIds`               |
| `drag:end`    | The move is committed (on both lists of a move); render it here                          | `toContext`, `toIndex`, `orderedIds`, `fromOrderedIds`, `toOrderedIds` |
| `drag:cancel` | Escape, a refusal, focus leaving the item, or the item being removed                     | `reason`                                                               |
| `drag:revert` | `revertDragItem(id)` or `revertDragMove(moveId)` undid a move                            | as `drag:end`                                                          |

Context options are `id`, `group` (lists sharing one trade items), `label` (announced, and the list's `aria-label`), `disabled`, `accepts(detail)`, `messages`, `orientation` (measured by default: a flex row is horizontal) and `controlled`. Items take `data-drag-label` for announcements. An item gets `tabindex="0"` and the instructions' `aria-describedby`, and `role="button"` only when it isn't a list item: an `<li>` (or a child of `role="list"`) keeps its role, so the list keeps its items. An item with links or buttons inside should give the drag its own handle. Announcements go to the page's Announcer when one hears them ([D-073](../../contributing/decisions.md#d-073-one-announcer-per-page-fed-by-events)), else to the engine's own live region, which exists from the first registration. The keyboard mode isn't a single-pointer alternative to dragging (WCAG 2.5.7): a board or sortable list should also offer a click path, such as a "Move to…" menu. `configureDragAndDrop({ messages, keys, dragThreshold, touchDelay, autoScroll })` changes the defaults for the page; translate the messages there. The indicator's color is `--drag-indicator-color`, else `--apui-color-primary`.

## Dashboard grid (not Zag)

DashboardGrid (#153, [D-063](../../contributing/decisions.md#d-063-dashboardgrid-stores-one-layout-and-works-out-narrower-grids)) runs on `src/widgets/dashboard-grid/`. `layout.ts` holds the rules as pure functions over a layout (`{ id, x, y, w, h, size }` per widget, for the widest grid): `dashboardReadingOrder`, `dashboardProject` (a narrower grid places the widgets in reading order with CSS Grid's sparse auto-placement, each as wide as it allows, so a server render lands on the same cells), `dashboardPackBack` and `dashboardReorder` (a narrow grid's new order goes back into the wide layout: the widgets before the first change keep their cells and the rest follow in the new order), `dashboardPlace`, `dashboardMove` and `dashboardResize` (collisions only push down), `dashboardStepSize` and `dashboardNearestSize` for the named sizes, and `dashboardNormalize` for a stored layout. `createDashboardGrid(root, options)` is the controller every stack shares: it reads the current column count from the CSS, writes each widget's projected cells, and handles the grip, header and resize-handle drags (a long-press on touch, edge auto-scroll, a snapping preview, pushed widgets gliding unless motion is reduced) and the keys (Space or Enter, the arrows, Shift and the arrows, Escape, Delete). Every drag has a single-click alternative (WCAG 2.5.7): clicking the grip picks a widget up and drops it, a click on the grid puts a held widget there, and a size chip rendered as a `<button>` steps to the next size (`strings.sizeButton` names it). Each step is announced through the page's Announcer, or the drag-and-drop engine's live region when no Announcer heard it. Previews are worked out from the layout at pick-up, so widgets a drag passes over aren't left pushed down. It's controlled: `onLayoutChange(layout, change)` reports a drop, resize or removal, and the controller shows the layout it's given back. The Alpine plugin registers `apuiDashboardGrid` (`layout` is plain state, so `$wire.entangle()` binds it; widgets move into reading order in the DOM after a change); React and Vue use `useDashboardGrid`, which gives the reading order and each widget's cells to render.

## React and Vue

The hooks and composables run the same widget definitions through Zag's own framework adapters, so they emit the same parts, ARIA, `data-scope` and `data-part` as the Alpine adapter. Install the Zag adapter for your stack next to the package; it and the framework are optional peer dependencies:

```sh
npm install @artisanpack-ui/behavior @zag-js/react   # or @zag-js/vue
```

Each returns Zag's API: state (`open`, `value`, `inputValue`), actions, and a `get<Part>Props()` per part to spread (React) or `v-bind` (Vue) onto its element.

```tsx
import { type ComboboxItem, useCombobox, useDialog } from '@artisanpack-ui/behavior/react';
import { useState } from 'react';

function EditProfile() {
  const [open, setOpen] = useState(false);
  const dialog = useDialog({ open, onOpenChange: ({ open }) => setOpen(open) });

  return (
    <>
      <button {...dialog.getTriggerProps()}>Edit profile</button>
      <div {...dialog.getBackdropProps()} />
      <div {...dialog.getPositionerProps()}>
        <div {...dialog.getContentProps()}>
          <h2 {...dialog.getTitleProps()}>Edit profile</h2>
          <button {...dialog.getCloseTriggerProps()}>Cancel</button>
        </div>
      </div>
    </>
  );
}

function CountryPicker({ countries }: { countries: ComboboxItem[] }) {
  const combobox = useCombobox({ items: countries, defaultValue: 'fr' });

  return (
    <div>
      <label {...combobox.getLabelProps()}>Country</label>
      <div {...combobox.getControlProps()}>
        <input {...combobox.getInputProps()} />
        <button {...combobox.getTriggerProps()} aria-label="Show countries">
          ▾
        </button>
      </div>
      <div {...combobox.getPositionerProps()}>
        <ul {...combobox.getContentProps()}>
          {combobox.items.map((item) => (
            <li key={item.value} {...combobox.getItemProps({ item })}>
              {item.label}
            </li>
          ))}
          <li {...combobox.getEmptyProps()}>No countries match.</li>
        </ul>
      </div>
    </div>
  );
}
```

Vue composables take the options as an object, a ref or a getter, so they can follow props, and return a computed API:

```vue
<script setup lang="ts">
import { useDialog } from '@artisanpack-ui/behavior/vue';

const open = defineModel<boolean>('open', { default: false });
const dialog = useDialog(() => ({
  open: open.value,
  onOpenChange: (details) => (open.value = details.open),
}));
</script>

<template>
  <button v-bind="dialog.getTriggerProps()">Edit profile</button>
  <div v-bind="dialog.getBackdropProps()" />
  <div v-bind="dialog.getPositionerProps()">
    <div v-bind="dialog.getContentProps()">
      <h2 v-bind="dialog.getTitleProps()">Edit profile</h2>
      <button v-bind="dialog.getCloseTriggerProps()">Cancel</button>
    </div>
  </div>
</template>
```

|                  | Controlled   | Uncontrolled        | Reports changes                                 |
| ---------------- | ------------ | ------------------- | ----------------------------------------------- |
| Dialog           | `open`       | `defaultOpen`       | `onOpenChange({ open })`                        |
| Combobox value   | `value`      | `defaultValue`      | `onValueChange({ value })`                      |
| Combobox listbox | `open`       | `defaultOpen`       | `onOpenChange({ open })`                        |
| Combobox text    | `inputValue` | `defaultInputValue` | `onInputValueChange({ inputValue, reason })`    |
| DropdownMenu     | `open`       | `defaultOpen`       | `onOpenChange({ open })`, `onSelect({ value })` |
| Tabs             | `value`      | `defaultValue`      | `onValueChange({ value })`                      |

A toaster's region is `useToaster({ toaster })`, where `toaster = createToaster({ … })`; render each of its `toasts` with `useToast(entry, region.service, index)`, as the Alpine toaster does. Checkbox and radio menu items are `getOptionItemProps({ type, value, checked, onCheckedChange })`.

- **Controlled** state follows the prop: the widget reports a change through the callback and waits for the prop to change, so a parent that ignores it keeps the widget where it is. In Vue that's `v-model:open` and `v-model` (`update:open`, `update:modelValue`) on the components built on these.
- Callbacks report changes the widget makes, not changes to the prop, the same as `open-change` and `value-change` in Alpine.
- A combobox value is a string (or `null`), or an array with `multiple`, as in Alpine.
- Render `combobox.items`, not the items you passed: they're filtered by label as you type (ignoring case and accents). With `remote: true` they aren't; send the search to the server from `onInputValueChange` when `reason` is `input-change`, and pass the results back as `items`. The Alpine adapter hides filtered-out items instead of removing them; the parts and attributes of the items that render are the same.
- `getEmptyProps()` is the `empty` part, as `x-apui:empty` is in Alpine.
- Ids default to React's `useId()` and Vue's `useId()`. Pass `id` for the machine, and `ids` (`{ trigger: 'edit-trigger', … }`) to name parts yourself.
- The direction starts as `<html dir>`, since the hooks compute props before the elements exist; after mount each hook measures the direction the widget's parts sit in and hands it to the machine when it differs, so a `<div dir="rtl">` around a widget mirrors its parts, arrow keys and placements as `<html dir="rtl">` does. An explicit `dir` always wins. The toast region is fixed to the viewport, so it keeps `<html dir>`.

## Translations

Every string the package writes itself (names, hints, announcements, errors) is English and lives in an exported table, such as `COMBOBOX_LABELS` or `CONDITION_STRINGS`; components take replacements through `labels`, `strings`, `translations` or a `*Label` prop ([D-091](../../contributing/decisions.md#d-091-built-in-strings-are-tables-and-the-catalogue-is-generated-from-them)). `BEHAVIOR_STRINGS` collects every table by component.

`lang/en.json` is the catalogue, in Laravel's JSON shape: the English text is the key. It's generated from `BEHAVIOR_STRINGS`, so run `npm run i18n:extract --workspace @artisanpack-ui/behavior` after adding or changing a string, and add a new table to the registry. Locale files sit beside it (`lang/es.json`) and ship as `@artisanpack-ui/behavior/lang/<locale>.json`; a translation keeps the string's placeholders (`{count}`, or `:count` in the form editors). `npm run i18n:check` (run in CI) fails when `en.json` is stale or a locale file is missing keys, has extra or empty ones, or changes placeholders.

The package ships `es`, `fr`, `de`, `pt_BR`, `ja`, `zh_CN`, `it` and `ar` (#129–#136). They're machine translated and waiting on review by fluent speakers, so check the strings your app shows and override any that read wrong.

To load a catalogue and override some of it, spread your strings over it and translate the tables you pass:

```ts
import {
  BEHAVIOR_STRINGS,
  configureDragAndDrop,
  translateStrings,
  translateText,
} from '@artisanpack-ui/behavior';
import { useDatePicker } from '@artisanpack-ui/behavior/react';
import es from '@artisanpack-ui/behavior/lang/es.json';

const catalogue = { ...es, Clear: 'Vaciar' };
const strings = translateStrings(BEHAVIOR_STRINGS, catalogue);

useDatePicker({ labels: strings.datePicker /* … */ });
configureDragAndDrop({ messages: strings.dragAndDrop });
translateText('No changes', catalogue);
```

Livewire translates the same English keys through `__()`. Plural tables carry English's categories (`rate`, `rateOne`). A locale with more categories writes them into the base string's translation, separated by `|`, in Laravel's syntax (D-093): one form per `Intl.PluralRules` category the locale has, in the order zero, one, two, few, many, other (Arabic has six, so `"{count} unsaved changes"` maps to six forms), or Laravel's explicit counts and ranges (`{0} …|[1,9] …|[10,*] …`). A form may leave the number out ("تغييران غير محفوظين", two changes). `pluralForm(text, count, locale)` picks the form, and every plural helper runs through it; the category-suffixed names (`rateFew`) still work through the component's options. Locales take Laravel's form (`pt_BR`) or BCP 47 (`pt-BR`): `normalizeLocale` turns one into the other before `Intl` sees it.

When the catalogue and the display use different locales, pass `pluralLocale` for the catalogue language. For example, `{ locale: 'en-US', pluralLocale: 'ar' }` selects Arabic plural forms and displays counts with English digits. EventLog, SettingsLayout, SaveStatus and LiveIndicator use `locale` for both by default. ConditionBuilder takes `pluralLocale` for its limit text. The standalone helpers `eventLogPlural` (after `values`), `eventLogStatus`, `settingsLayoutPlural` and `conditionLimitText` take it as their last argument.

## Positioning

```js
import { position } from '@artisanpack-ui/behavior';

const stop = position(trigger, panel, { placement: 'end-start', gutter: 8 });
```

Placements are logical ([D-004](../../contributing/decisions.md#d-004-rtl-is-a-launch-requirement)): `start` and `end` sides follow the text direction, and `-start`/`-end` alignment mirrors in RTL. `position()` keeps the panel in place as either element moves, resizes or scrolls; call the returned function to stop. Widgets whose machine positions its own content take `zagPositioning()` instead.

## The adapter interface

```ts
interface WidgetDefinition<Schema, Api> {
  scope: string; // data-scope on every part
  machine: Machine<Schema>;
  connect(service, normalize): Api; // state → props per part
}
```

Every stack runs the same definitions, so markup, ARIA, `data-scope` and `data-part` are identical across them. Alpine and plain DOM use `createWidget(definition, props)`, which starts the machine and keeps bound nodes in sync (`widget.bind(node, (api) => api.getContentProps())`). React and Vue run the same `machine` and `connect` through Zag's framework adapters (`useMachine`), and map their options onto machine props in one shared place, so the two can't drift.

## Tests

`npm test --workspace @artisanpack-ui/behavior` drives the widgets in Chromium with Alpine and its morph plugin (the morph Livewire uses): focus, keyboard, ARIA, bound state, morph survival, remote search, teardown and RTL positioning. The React and Vue hooks get the same checks plus their controlled and uncontrolled patterns, from fixtures bundled with esbuild, and a parity test renders Dialog and Combobox in all three stacks and compares every part's attributes, closed and open.
