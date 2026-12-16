# Decision log

Decisions that shape the design system. To change one, add a new entry that supersedes it rather than editing the old one.

| ID | Decision | Issue | Date |
|---|---|---|---|
| [D-001](#d-001-no-separate-brand) | No separate brand: it stays ArtisanPack UI | #7 | 2026-11-01 |
| [D-002](#d-002-the-css-namespace-is-apui) | The CSS namespace is `apui` | #7 | 2026-11-01 |
| [D-003](#d-003-full-parity-at-launch-with-four-exceptions) | Full parity at launch, with four exceptions | #8 | 2026-11-01 |
| [D-004](#d-004-rtl-is-a-launch-requirement) | RTL is a launch requirement | #9 | 2026-11-01 |
| [D-005](#d-005-visual-direction-strata--edges) | Visual direction: Strata + edges | #14 | 2026-11-08 |
| [D-006](#d-006-glass-is-a-surface-not-a-theme-preset) | Glass is a surface, not a theme preset | #23 | 2026-11-08 |
| [D-007](#d-007-tokens-moves-here-1x-is-frozen-next-release-is-200) | `tokens` moves here; 1.x is frozen, next release is 2.0.0 | #17 | 2026-11-08 |
| [D-008](#d-008-token-source-format-and-build) | Token source format and build | #18, #19 | 2026-11-09 |
| [D-009](#d-009-css-lint-scope-and-a-scoped-reset) | CSS lint scope and a scoped reset | #21 | 2026-11-09 |
| [D-010](#d-010-presets-may-reassign-color-ramps-and-the-radius-scale) | Presets may reassign color ramps and the radius scale | #23, #27 | 2026-11-09 |
| [D-011](#d-011-the-tailwind-preset-only-adds-and-apui-sits-under-utilities) | The Tailwind preset only adds, and `apui` sits under utilities | #24 | 2026-11-09 |
| [D-012](#d-012-headless-means-no-apuicomponents-layer) | Headless means no `apui.components` layer | #25 | 2026-11-09 |
| [D-013](#d-013-the-theme-generator-is-a-cli-plus-a-web-builder-on-the-docs-site) | The theme generator is a CLI, plus a web builder on the docs site | #30 | 2026-11-09 |
| [D-014](#d-014-without-a-bundler-use-the-prebuilt-composer-asset-no-official-cdn-build-at-10) | Without a bundler, use the prebuilt Composer asset; no official CDN build at 1.0 | #31 | 2026-11-09 |
| [D-015](#d-015-the-behavior-engine-is-zag-with-floating-ui) | The behavior engine is Zag, with Floating UI | #32, #37 | 2026-11-09 |
| [D-016](#d-016-the-quality-gates-ship-as-artisanpack-uitesting-plus-a-composer-kit) | The quality gates ship as `@artisanpack-ui/testing`, plus a Composer kit | #39, #40, #41, #43 | 2026-11-10 |
| [D-017](#d-017-icon-names-resolve-against-one-lucide-set-shipped-by-behavior) | Icon names resolve against one Lucide set, shipped by `behavior` | #44 | 2026-11-10 |
| [D-018](#d-018-form-fields-share-one-anatomy-and-route-attributes-to-the-native-control) | Form fields share one anatomy and route attributes to the native control | #45, #46, #47 | 2026-11-10 |
| [D-019](#d-019-overlays-put-the-root-class-on-the-panel-keep-zags-part-names-and-render-in-place-for-the-gates) | Overlays put the root class on the panel, keep Zag's part names, and render in place for the gates | #49, #50, #51 | 2026-11-11 |
| [D-020](#d-020-combobox-is-one-family-on-the-field-anatomy-tags-is-its-multiple--allowcreate-mode) | Combobox is one family on the field anatomy; Tags is its `multiple` + `allowCreate` mode | #54 | 2026-11-11 |
| [D-021](#d-021-datetime-is-datepickers-time-mode) | DateTime is DatePicker's `time` mode | #55 | 2026-11-11 |
| [D-022](#d-022-spotlight-composes-the-dialog-and-combobox-machines) | Spotlight composes the dialog and combobox machines | #57 | 2026-11-11 |
| [D-023](#d-023-the-navigation-menu-is-a-list-of-links-with-disclosure-sub-menus-tabs-is-an-engine-widget) | The navigation Menu is a list of links with disclosure sub-menus; Tabs is an engine widget | #56 | 2026-11-11 |
| [D-024](#d-024-router-links-plug-into-navigation-items-without-a-component-prop) | Router links plug into navigation items without a component prop | #56 | 2026-11-11 |
| [D-025](#d-025-form-wave-consolidations-selectgroup-radio-and-group) | Form wave consolidations: SelectGroup, Radio and `group` | #53 | 2026-11-11 |
| [D-026](#d-026-colorpicker-is-an-engine-widget) | ColorPicker is an engine widget | #53 | 2026-11-11 |
| [D-027](#d-027-a-field-with-several-controls-binds-through-x-modelable) | A field with several controls binds through `x-modelable` | #53 | 2026-11-11 |
| [D-028](#d-028-form-helpers-that-arent-machines-live-in-behaviorform) | Form helpers that aren't machines live in `behavior/form` | #53 | 2026-11-11 |
| [D-029](#d-029-drawer-popover-and-tooltip-draw-their-own-arrow-and-take-the-authors-control-as-the-trigger) | Drawer, Popover and Tooltip draw their own arrow and take the author's control as the trigger | #58, #59 | 2026-11-12 |
| [D-030](#d-030-accordion-and-collapse-are-engine-widgets) | Accordion and Collapse are engine widgets | #58 | 2026-11-12 |
| [D-031](#d-031-appshells-navigation-is-a-menu) | AppShell's navigation is a Menu | #58 | 2026-11-12 |
| [D-032](#d-032-grid-and-stack-are-token-driven-layout-primitives-in-every-stack) | Grid and Stack are token-driven layout primitives in every stack | #58 | 2026-11-12 |
| [D-033](#d-033-divider-replaces-separator) | Divider replaces `separator` | #58 | 2026-11-12 |
| [D-034](#d-034-loading-progress-progressradial-and-alert) | Loading, Progress, ProgressRadial and Alert | #60 | 2026-11-12 |
| [D-035](#d-035-soft-status-surfaces-get-their-high-contrast-edge-from-a-theme-token) | Soft status surfaces get their high-contrast edge from a theme token | #60, #61 | 2026-11-12 |
| [D-036](#d-036-emptystate-and-errorstate-share-one-anatomy) | EmptyState and ErrorState share one anatomy | #60 | 2026-11-12 |
| [D-037](#d-037-the-livewire-only-components-as-built-streamablecontent-and-imagelibrary) | The Livewire-only components as built: StreamableContent and ImageLibrary | #60, #61 | 2026-11-12 |
| [D-038](#d-038-data-display-helpers-live-in-behaviordata) | Data-display helpers live in `behavior/data` | #61 | 2026-11-12 |
| [D-039](#d-039-stat-and-kpicard-statgroup-is-dropped) | Stat and KpiCard; StatGroup is dropped | #61 | 2026-11-12 |
| [D-040](#d-040-timeline-follows-the-composition-rule) | Timeline follows the composition rule | #61 | 2026-11-12 |
| [D-041](#d-041-imageslider-is-a-carousel-widget-imagegallerys-lightbox-is-a-dialog) | ImageSlider is a carousel widget; ImageGallery's lightbox is a dialog | #61 | 2026-11-12 |
| [D-042](#d-042-table-has-one-table-scope) | Table has one `table` scope | #62 | 2026-11-12 |
| [D-043](#d-043-heading-and-text-listitem-lives-in-a-list) | Heading and Text; ListItem lives in a List | #58 | 2026-11-12 |
| [D-044](#d-044-usermenu-composes-dropdownmenu-avatar-colors-initials-by-name) | UserMenu composes DropdownMenu; Avatar colors initials by name | #58, #61 | 2026-11-12 |
| [D-045](#d-045-chart-draws-its-own-svg-from-shared-geometry) | Chart draws its own SVG from shared geometry | #63 | 2026-11-12 |
| [D-046](#d-046-chart-tooltips-are-a-shared-dom-controller-and-chart-scope-is-limited-to-the-spec) | Chart tooltips are a shared DOM controller, and chart scope is limited to the spec | #63 | 2026-11-12 |
| [D-047](#d-047-calendar-date-math-is-shared-and-livewire-has-two-tags) | Calendar date math is shared, and Livewire has two tags | #64 | 2026-11-12 |
| [D-048](#d-048-calendar-anatomy-and-accessible-names) | Calendar anatomy and accessible names | #64 | 2026-11-12 |
| [D-049](#d-049-markdown-renders-the-same-html-in-every-stack) | Markdown renders the same HTML in every stack | #65 | 2026-11-12 |
| [D-050](#d-050-code-clipboard-and-kbd) | Code, Clipboard and Kbd | #65 | 2026-11-12 |
| [D-051](#d-051-icon-and-the-directional-icon-list) | Icon and the directional icon list | #65 | 2026-11-12 |
| [D-052](#d-052-swap-is-a-token-driven-primitive-in-every-stack) | Swap is a token-driven primitive in every stack | #65 | 2026-11-12 |
| [D-053](#d-053-carousel-runs-on-the-d-041-carousel-widget) | Carousel runs on the D-041 carousel widget | #65 | 2026-11-12 |
| [D-054](#d-054-theme-choice-lives-in-behavior-and-applies-before-first-paint) | Theme choice lives in `behavior` and applies before first paint | #65 | 2026-11-12 |
| [D-055](#d-055-themepreview-is-a-blade-card-picker) | ThemePreview is a Blade card picker | #65 | 2026-11-12 |
| [D-056](#d-056-upgrade-rules-are-generated-and-every-stack-applies-the-same-ones) | Upgrade rules are generated, and every stack applies the same ones | #67 to #70 | 2026-11-12 |
| [D-058](#d-058-markdowns-toolbar-runs-on-one-engine-in-behavior-and-its-shortcuts-belong-to-the-instance) | Markdown's toolbar runs on one engine in `behavior`, and its shortcuts belong to the instance | #157 | 2026-12-14 |
| [D-059](#d-059-savestatus-announces-what-changed-not-every-save) | SaveStatus announces what changed, not every save | #156 | 2026-12-14 |
| [D-060](#d-060-outline-reads-headings-in-the-browser-and-marks-the-section-being-read) | Outline reads headings in the browser and marks the section being read | #155 | 2026-12-14 |
| [D-061](#d-061-filterchip-owns-a-popover-panel-and-grows-to-44px-in-comfortable-density) | FilterChip owns a Popover panel and grows to 44px in comfortable density | #154 | 2026-12-14 |
| [D-062](#d-062-external-manifests-let-satellite-packages-run-the-gates-on-their-own-components) | External manifests let satellite packages run the gates on their own components | #144 | 2026-12-14 |
| [D-063](#d-063-dashboardgrid-stores-one-layout-and-works-out-narrower-grids) | DashboardGrid stores one layout and works out narrower grids | #153 | 2026-12-14 |
| [D-064](#d-064-chart-grows-the-analytics-layers-without-changing-the-charts-it-already-draws) | Chart grows the analytics layers without changing the charts it already draws | #164 to #166, #168 | 2026-12-15 |
| [D-065](#d-065-funnelchart-is-html-mirrors-in-rtl-and-its-drop-off-is-a-button) | FunnelChart is HTML, mirrors in RTL, and its drop-off is a button | #167 | 2026-12-15 |
| [D-066](#d-066-a-prop-or-part-can-carry-the-props-it-needs-in-the-gates) | A prop or part can carry the props it needs in the gates | #164 to #168 | 2026-12-15 |

## D-001: No separate brand

**Decision.** The system has no brand name of its own. Docs call it the ArtisanPack UI Design System, descriptively. The package names in #16 stand: `@artisanpack-ui/tokens`, `css`, `behavior` and `manifest`.

**Why.** ArtisanPack UI already owns the npm scope (`@artisanpack-ui/react` 1.0.1, `vue` 1.0.0, `tokens` 1.0.1), the Composer vendor and the docs domain. A second name would add something to maintain and explain without unlocking anything.

## D-002: The CSS namespace is `apui`

**Decision.** Everything the design system puts in the global CSS namespace uses `apui`, replacing the `ap` planned in #18 and #21:

| Kind | Example |
|---|---|
| Root class | `.apui-button` |
| Custom property | `--apui-color-primary`, `--apui-button-radius` |
| Cascade layer | `@layer apui.reset, apui.tokens, apui.components, apui.utilities` |

**Why.** `visual-editor` is released and already uses `ap`. Its frontend output includes `.ap-tabs` and `.ap-accordion`, about 630 `.ap-*` selectors in all, and `--ap-*` variables in 105 files. The design system's Tabs and Accordion would collide with those rules on any page that mixes editor content with design-system components. Nothing from the design system has shipped, so renaming here costs only documents. Renaming in `visual-editor` would need deprecations for saved content.

`apui` had no matches across the packages when this was decided.

**Scope.** This covers only the CSS namespace. The `ap.` hook prefix, the `ap*` PHP helpers and `visual-editor`'s own `ap-` classes stay as they are.

## D-003: Full parity at launch, with four exceptions

**Decision.** Every component ships in Livewire, React and Vue at launch, except:

| Component | At launch | Why |
|---|---|---|
| **ImageLibrary** | Livewire only | Tied to Livewire uploads and `WithMediaSync`. React and Vue already have `media-library`'s own `MediaModal` and `MediaGrid`. |
| **StreamableContent** | Livewire only | Built on `wire:stream`. React and Vue would need a different transport, and nothing downstream asks for one. |
| **ThemePreview** | Livewire only | A theming dev tool, not a UI component. May move to the theme builder (#30). |
| **RichTextEditor** | All three, different engines | TinyMCE stays Livewire-only. React and Vue keep their lighter editor, so the component exists everywhere but its capabilities differ. |

Signature is **not** an exception, though #8 named it as a candidate. `forms` already has working React and Vue signature pads, so the port starts from those.

**Why.** One API across stacks is the point of the project, so deferring components because they are unused today would build in the drift it exists to remove. The port list is also shorter than it looks in the parity matrix, because several entries are consolidation candidates. "Zero downstream use" is weak evidence as well: the scan only covers first-party packages.

**What this requires.**

- The manifest records which stacks a component ships in, and any per-stack capability differences (#26).
- The parity tests and visual regression run only for those stacks (#39, #41).
- An exception is not a removal. These components still get rebuilt on the design system in the stacks they ship in.

**Extended by [D-037](#d-037-the-livewire-only-components-as-built-streamablecontent-and-imagelibrary):** StreamableContent and ImageLibrary as built.

## D-004: RTL is a launch requirement

**Decision.** Every component works in RTL at launch, with these rules:

- **CSS:** logical properties only, enforced by stylelint from #21. Physical properties need an explicit, commented exception.
- **API:** `start` and `end`, never `left` and `right`, as the [vocabulary](inventory/vocabulary.md) already says.
- **Behavior:** arrow-key navigation and positioning follow the text direction.
- **Icons:** directional icons mirror. Icons that do not imply direction stay as they are.
- **Visual regression:** one RTL pass per fixture from the pilot on, in all three stacks, using the default theme and density only. RTL is not multiplied across themes and densities, so it adds a single pass instead of doubling the matrix.
- **Stays LTR:** Chart plot content, and the content of Code and Diff. The controls around them still mirror.

**Why.** All the CSS is being rewritten, so logical properties cost almost nothing now, whereas a retrofit would touch every component in three stacks. Today's libraries have no RTL support: about 2,450 physical Tailwind utilities against 42 logical ones (a rough count), and only `en`, `de`, `es` and `fr` locales ship. Fixtures are part of the decision because logical CSS alone would not catch arrow-key or positioning bugs, and that breakage would build up unseen.

**Extended by [D-064](#d-064-chart-grows-the-analytics-layers-without-changing-the-charts-it-already-draws) and [D-065](#d-065-funnelchart-is-html-mirrors-in-rtl-and-its-drop-off-is-a-button):** ranked horizontal bars and funnels aren't a time axis, so they mirror; time axes still stay LTR.

## D-005: Visual direction: Strata + edges

**Decision.** The default visual language is **Strata + edges**:

- Surfaces separate by tone: each layer is one lightness step from the one below.
- Every container carries a hairline edge (`--apui-border-muted`), so a component reads correctly whatever it is placed on.
- Shadows mark only things that float.
- Controls are round (`--apui-radius-control`), text fields gently rounded and containers rectangular.
- Geist and Geist Mono (OFL), Lucide icons (ISC).
- A neutral, steel-blue primary with grays tinted toward it.

Ledger (lines, near-square, tight) and Harbor (space and soft shadow, ink primary) ship as alternate presets that change token values only. The full spec is in [`design/`](../design/README.md).

**Why.** Three directions were explored (#13): Strata (tone), Ledger (lines) and Harbor (space). Judged as a component library rather than as screens, tone alone fails when a component lands on a same-toned background, shadow-led depth only works in light mode, and lines alone read as generic enterprise UI. Strata with an edge token on every surface keeps the calm tonal look of the references while working on any background and in both themes. Shipping the other two as presets proves the token structure lets developers change the whole personality without touching components.

**Answers to the token audit's open questions** (#6), for #20:

| # | Question | Answer |
|---|---|---|
| 1 | Surface mapping | Add `--apui-surface-page`. Order: sunken, page, default, raised, overlay, plus glass and inverse |
| 2 | Glass count | One recipe: 80% surface tone, blur, saturation, rim and `--apui-elevation-glass` |
| 3 | Glass as surface or preset | A surface only (D-006) |
| 4 | Glass and text | 80% opacity floor plus `--apui-text-muted-glass`, checked against black, white, red and blue backdrops |
| 9 | Elevation levels | A named set: `raised` (none in Strata), `overlay`, `glass` |
| 10 | Theme selector | One attribute, `data-theme`, on any element |

## D-006: Glass is a surface, not a theme preset

**Decision.** Glass is `surface="glass"` (`data-surface="glass"`) on container components: Card, Dialog, DropdownMenu, Toast, Navbar, Alert and Table. There is no `glass` theme preset. #23 ships light, dark and high-contrast, plus the Ledger and Harbor style presets.

**Why.** A glass theme would put glass on every surface, which the brief rules out, and it can't guarantee text contrast without knowing the backdrop. As a surface it is opt-in where a backdrop is worth showing, with a contrast floor, and it falls back to `--apui-surface-raised` under `prefers-reduced-transparency`, without `backdrop-filter` support, and in high contrast.

## D-007: `tokens` moves here; 1.x is frozen, next release is 2.0.0

**Decision.** `@artisanpack-ui/tokens` lives in this repo from 1.0.1, with its history. The React monorepo no longer contains it.

- **1.x is frozen at 1.0.1.** No more 1.x releases. React and Vue depend on `^1.0.1` from npm until they migrate to the new tokens.
- **The next release is 2.0.0**, cut with the other design-system packages in #81. It switches the format to W3C DTCG (#18 to #20) and the custom properties to `--apui-*` (D-002), so it is a breaking change.
- The package stays `private` here until then, so changesets can't publish a 1.x by accident.

**Why.** The issue already expected a major, because the format changes. Freezing 1.x keeps one source of truth without publishing anything in between: React and Vue keep working against the 1.0.1 already on npm, and pinning `^1.0.1` instead of `*` stops them from picking up 2.0.0 before they're ready for it. A fix that can't wait for 2.0.0 can still go out as a 1.0.x from this repo by lifting `private` for that release.

## D-008: Token source format and build

**Decision.**

- The source is DTCG 2025.10 JSON with object values (`{ "value": 16, "unit": "px" }`, `{ "colorSpace": …, "components": … }`), in `packages/tokens/tokens/`. The directory sets the tier: `primitive/`, `semantic/`, `component/`.
- Two extensions are documented: `dimension` also takes `em` and `ch`, and `color` takes only `srgb` (with a matching hex) and `oklch`.
- Modes are one file per mode under `modes/<axis>/`, for `theme` and `density`, switched by `data-theme` and `data-density` on any element.
- A small dependency-free Node build writes CSS (in `@layer apui.tokens`), a typed TypeScript map and a PHP array. The outputs are committed, and `npm run build` fails when they are stale.
- The 1.x modules (`cn`, `resolveColor`, glass helpers, DaisyUI color maps, the Tailwind plugin) are removed in 2.0.0. The Tailwind preset returns in #24, generated from the tokens.
- Motion, which the spec doesn't define, takes the 1.x duration scale and standard easings, plus semantic `motion.*` tokens.

**Why.**

- Object values are the stable DTCG form, and the string forms are deprecated. The extensions cover the three spec values DTCG can't express (letter spacing in `em`, `measure` in `ch`, and exact hex output) without bending the rest.
- One file per mode keeps every file valid DTCG on its own.
- Re-declaring the tokens that alias a mode token in every mode block is what makes subtree theming and density work in CSS. Style Dictionary would need custom formats for that, and for PHP, so a ~500-line builder is simpler and fully deterministic.
- Committing outputs lets PHP consumers read the array without Node, and makes every token change reviewable as a diff.

## D-009: CSS lint scope and a scoped reset

**Decision.**

- Stylelint bans every physical side property (`*-left`, `*-right`, `*-top`, `*-bottom`, `left`, `right`, `top`, `bottom`, the physical corner radii, and `left`/`right` values of `float`, `clear`, `text-align` and `caption-side`), plus box shorthands whose left and right values differ.
- `width` and `height` stay allowed.
- An exception takes `stylelint-disable-next-line … -- reason`, and an exception without a reason fails.
- The reset applies only inside elements with an `apui-` class, at zero specificity through `:where()`.
- An element with `data-theme` also gets `color: var(--apui-text-default)` and the matching `color-scheme`. It gets no background.

**Why.**

- Banning the block-axis sides as well keeps one simple rule ("logical only") and leaves room for vertical writing modes.
- Sizes don't flip in RTL, and the spec uses them throughout, so banning them would add exceptions without catching a bug.
- A page-wide reset would restyle the host app's markup, which a component library loaded into existing Laravel, React and Vue apps must not do.
- Text inherits as a computed color, so without the `data-theme` rule a dark region on a light page keeps the page's dark text. The element opts in through the attribute, so this stays scoped. Backgrounds are left to the surfaces the components paint.

## D-010: Presets may reassign color ramps and the radius scale

**Decision.**

- A **preset** is a named set of token reassignments, switched by `data-preset` on any element. It lives in `packages/tokens/presets/<name>/` as a `base.json` plus optional `<axis>/<mode>.json` files, all plain DTCG. The build validates the merged token set and writes `generated/presets/<name>.css` in `@layer apui.tokens`, plus TypeScript and PHP maps.
- A preset reassigns **existing** tokens only. It may reassign semantic and component tokens and, of the primitives, **color ramps and the radius scale**. Spacing, durations, font weights and other primitives stay fixed.
- **Themes** (`light`, `dark`, `high-contrast`) still reassign semantic tokens only.
- Components still read semantic and component tokens only, so a preset never needs a component change.
- Every preset passes the same contrast checks as the default, in every theme.
- Ledger and Harbor ship in `@artisanpack-ui/css`. Brand presets, including the `forest` example, are opt-in imports.

**Why.**

- The spec's Ledger preset reassigns the gray ramp and the radius scale (`design/presets.md`), and its rebrand guide reassigns the primary and gray ramps. Expressing that through semantic tokens alone would mean restating every gray-based role in every theme, and a ramp edit couldn't cascade.
- Allowing only color ramps and radii keeps the rhythm (space) and motion fixed, so a preset changes personality without breaking layout.
- A custom property is computed where it is declared. The preset CSS therefore re-declares every token that depends on a reassigned one, for every mode it varies by. Its selectors cover the preset on the same element as the mode, inside it and around it, so `data-theme` and `data-density` keep working at any nesting.

**Limits.** Presets don't nest back: `data-preset="ledger"` inside a Harbor region works, but there is no `strata` preset that restores the default inside a preset region. With two different themes nested *above* a preset element, the last mode block in source order wins over the nearer one. Put `data-theme` on the preset element, or inside it, when you mix them.

## D-011: The Tailwind preset only adds, and `apui` sits under utilities

**Decision.**

- `@artisanpack-ui/css/tailwind` is one `@theme inline` block, generated from the token map by mapping rules, with no hand-written list. Each utility reads the `--apui-*` property, so utilities follow theme, density and preset at runtime.
- It **only adds** theme variables. It never redefines one of Tailwind's defaults, which a test checks against `tailwindcss/theme.css`. The token font families map to `font-ui`, `font-code` and `font-display`, not to `font-sans` and `font-mono`.
- Apps put the whole `apui` layer between Tailwind's `base` and `components`:

  ```css
  @layer theme, base, apui, components, utilities;
  @import 'tailwindcss';
  @import '@artisanpack-ui/css';
  @import '@artisanpack-ui/css/tailwind';
  ```

**Why.**

- If `font-sans` were remapped, importing the preset would change the base font of every Tailwind app, and components that inherit their font would render differently with and without it. Additive means the preset is safe to add or remove.
- `apui.reset` … `apui.utilities` are sublayers of one `apui` layer, so a single statement places them. Above `base`, Preflight never overrides what a component sets. Below `utilities`, a utility class on a component still wins. The tests compile this setup with Tailwind and compare the rendering in Chromium.

## D-012: Headless means no `apui.components` layer

**Decision.**

- `@artisanpack-ui/css/headless` (`dist/headless.css`) is the full bundle minus every `./components/` import. It is built from the same entry, so the two can't drift.
- It keeps the reset, tokens, presets and utilities. `.apui-sr-only` still hides text, the focus ring utility still works, and headless markup can still read the tokens.
- Markup, ARIA and behavior are identical in both modes. The tests compare the DOM and the accessibility tree before and after interaction.
- Component CSS must not change what assistive technology gets: no `display: none` for state and no text in `content`. State is markup (`hidden`, `aria-*`, `data-state`).
- `dist/assets.php` lists the entry points (`default`, `headless`, `tailwind`) for the Livewire package's published assets (#42).

**Why.** Dropping one layer is the only form of headless that can't drift from the styled build. Keeping the utilities avoids a headless build that suddenly shows screen-reader text.

## D-013: The theme generator is a CLI, plus a web builder on the docs site

**Decision.**

- The generator is the CLI: `apui-generate-preset` from `@artisanpack-ui/tokens` (#27), and `php artisan artisanpack:generate-theme` in Livewire UI Components 3.0, on the same generator core.
- A **web theme builder** also ships, on docs.artisanpackui.dev: brand inputs in, a live preview in every theme and density, the contrast report, and the preset out as CSS, DTCG, PHP or JSON. It's tracked in the docs repo (ArtisanPack-UI/artisanpack-ui-docs#196), not here, because the docs site UI is rebuilt after the design system is complete.
- The builder runs the generator core in the browser rather than reimplementing it, so the CLI and the web produce the same preset from the same inputs.
- The token playground (#29) stays a token explorer. It doesn't export presets.

**Why.** The builder is the strongest showcase of the token structure: one color in, a fully re-themed system out, with contrast guaranteed by the same checks as the build. Putting it in the docs repo keeps it out of the 1.0 critical path and lets it use the rebuilt docs UI instead of being built twice. Sharing the generator core means the two can't disagree.

## D-014: Without a bundler, use the prebuilt Composer asset; no official CDN build at 1.0

**Decision.**

- Apps without a bundler use the **prebuilt CSS and JS** that Livewire UI Components publishes through `vendor:publish` (#42), from the `dist/assets.php` entry points (D-012). That is the only supported bundler-free path at 1.0.
- There is **no official CDN build** at 1.0. Once the packages are public (#81), jsDelivr and unpkg serve their files anyway, but without a global bundle, integrity hashes or a compatibility promise, so the docs don't present them as supported.
- An official CDN build (a self-registering Alpine adapter bundle, minified CSS, SRI hashes, pinned URLs) is a future release, tracked in #97.

**Why.** The audience without a bundler is almost entirely Livewire apps, which already have Composer, so the published asset covers them with nothing new to build or support. A CDN build adds a separate bundle format and a smoke test to every release, which isn't worth doing before 1.0 when nothing asks for it yet. Keeping it as a tracked future release means the behavior package's build doesn't have to change shape for it later.

## D-015: The behavior engine is Zag, with Floating UI

**Decision.**

- **Zag.js is confirmed** as the state machine library for the engine widgets (Menu and DropdownMenu, Combobox, Select and Choices, Popover, Tooltip, Dialog, Modal and Drawer, Tabs, DatePicker, the Toast stack and Spotlight). **Floating UI** positions everything Zag doesn't. The fallback (Floating UI plus small in-house machines) isn't needed.
- `@artisanpack-ui/behavior` defines each widget once (`machine` + `connect`). Alpine runs it through the package's own adapter, `createWidget` plus `x-apui:<part>` directives; React and Vue run the same definitions through Zag's framework adapters (#36). Parts carry Zag's `data-scope` and `data-part`, as the CSS conventions require (#21).
- Zag is pinned to a minor (`~1.47.0`) and updated deliberately: the adapter relies on its DOM ids and effects, which a minor can change.
- **Every part of a Livewire component has a stable, server-rendered `id`.** The Blade components render one per part; items use `wire:key`.

**Evidence: the spike (#33 to #35).** Dialog and Combobox ran through the Alpine adapter on Livewire 3.7.3 and 4.4.2, driven by Playwright, and passed 35 of 35 checks on each:

| Requirement | Result |
|---|---|
| Morphing | A dialog stays open, labelled and focus-trapped while server round trips re-render its teleported content. Combobox ARIA, the selected option and the input label survive `$refresh`. A morphed option list replaces the collection, and keyboard selection runs over the new items |
| `wire:model` | `open` and `value` are Alpine state, entangled both ways: the server opens and closes the dialog, and selections (single and multiple) reach the server |
| `wire:navigate` | Teardown releases the focus trap, scroll lock and `aria-hidden`, and adds no listeners per widget across round trips |
| Focus trap, Escape, scroll lock, portal | Pass, with `x-teleport` as the portal |
| Remote search | Typing updates an entangled `search`; the server's results replace the options |
| Livewire 3 and 4 | Both, with the same build |

The package tests repeat these in Chromium with Alpine's morph plugin, plus RTL positioning.

**What the spike found, and how the adapter handles it.**

- Livewire keys morphed elements by `wire:key`, then **`id`**. Zag gives every part an id, so a part rendered without one gets a different key from the server's and is replaced, stranding the machine's effects on a detached node. Hence the id rule above; the adapter passes author ids to the machine and warns about parts without one.
- Zag writes some state from effects rather than part props: `aria-hidden` on the page behind a modal, and a layer's inline `pointer-events`. A morph resets those, so the page behind an open modal became readable to screen readers again. The adapter carries them through the morph (`keepClientState`, hooked into Livewire's `morph.updating`) and restores inline styles that something outside strips.
- Zag's `spreadProps` caches what it last wrote, so it can't restore attributes a morph reset. The adapter applies props against the DOM instead.
- A morph removes list items before Alpine runs their cleanup, so the combobox drops detached items before rebuilding its collection.
- The classic-script build must target the browser: Zag reads `process.env.NODE_ENV`.

**Costs.**

- The bundler-free asset with Dialog and Combobox is 132 KB minified, 44 KB gzipped. `@zag-js/dom-query`, the combobox and its collection are most of it. Apps that bundle only pay for the widgets they import.
- Zag's part names differ from the spec in places: Dialog `backdrop`, `content` and `closeTrigger` against the spec's scrim, root and close; Combobox `content` and `item` against listbox and option. The vocabulary's standard parts (`trigger`, `content`, `item`) match Zag, so the Dialog pilot (#49) and the Combobox family (#54) settle the spec names against it rather than rename Zag's.
- `open-change` and `value-change` report changes the widget makes, not changes to the bound state, as in React and Vue.

**Why.** Zag passed every requirement on both Livewire versions with one build, and the problems the spike hit were in the adapter, not the machines: each has a fix that is now tested. Zag supplies the hard parts (focus trap, dismissal layers, `aria-hidden`, typeahead, collections, positioning) for all three stacks from one definition, which in-house machines would have to rebuild and keep at parity. Floating UI is already inside Zag's positioning, so using it directly for the rest adds nothing new.

**Extended by [D-030](#d-030-accordion-and-collapse-are-engine-widgets) and [D-041](#d-041-imageslider-is-a-carousel-widget-imagegallerys-lightbox-is-a-dialog):** Accordion, Collapse and the carousel join the engine widgets.

## D-016: The quality gates ship as `@artisanpack-ui/testing`, plus a Composer kit

**Decision.**

- The gates live in one place and every component repo runs the same code: **`@artisanpack-ui/testing`** (`packages/testing`, private until #81) holds the fixture builder, the React and Vue fixture hosts, the Playwright runner (`apui-gates check`), axe, the image diffs and the parity checks.
- **Fixtures come from the manifest.** Every variant × size × state, plus every other color × variant, rendered in each theme at the default density, plus one RTL sheet in the default theme and density (D-004). The states are hover, focus-visible and active for interactive components, forced through the DevTools protocol (no preview-only classes), plus each state prop (`disabled`, `loading`, …). A manifest can tune this with its optional `fixture` block. Stacks a component doesn't ship in are skipped (D-003).
- **One baseline per sheet, shared by all stacks.** Each stack diffs against it, and when several stacks render in one run they're diffed against each other. Baselines are Linux renders from CI.
- **Parity checks read rendered markup**, the same way in every stack: root class and element, `data-*` for variant/color/size/surface/orientation, evidence for state props, every other prop changes the markup, every part renders as `[data-scope][data-part]` and nothing else does. Vue's declared props and emits, and Blade's constructor and dispatched events, are compared too. Components are checked once their manifest is past `planned`.
- **The repo root is a Composer package, `artisanpack-ui/design-system`**, for the PHP side: the manifest classes, the docs example reader, the Blade fixture host and the Blade parity checks with a Pest `toMatchManifest` expectation. Livewire UI Components and the docs site require it.
- **Docs examples live next to the manifest**, in `packages/manifest/examples/<Name>/`: an `examples.json` and one source per shipping stack. `docsTables()` (TS) and `ManifestDocs::tables()` (PHP) build the props, parts, slots and events tables in each stack's spelling.

**Why.** Three copies of the gates, one per component repo, would drift exactly the way the components did. Reading markup, instead of each framework's type system, gives one rule set for Blade, React and Vue, and a broken reference component in each stack holds the TypeScript and PHP checks to the same messages. Composer is how PHP consumers already get ArtisanPack packages; a root `composer.json` avoids a second repo for a few classes that must match the manifests they read.

## D-017: Icon names resolve against one Lucide set, shipped by `behavior`

**Decision.**

- A string icon name (`leadingIcon="plus"`) resolves through a registry, in every stack. The default set is a Lucide subset (ISC) in `packages/behavior/icons/lucide.json`: the icons the components draw and the fixtures and docs use. Names are Lucide's, in kebab-case.
- React and Vue read it through `@artisanpack-ui/behavior/icons` (`resolveIcon`, `iconSvg`, `registerIcons`). Livewire UI Components copies the same JSON into PHP when it builds its assets (#42), so a name renders the same SVG, and the same pixels, in all three stacks. Apps register more names, or replace one, in each stack's registry.
- Every icon is the same `<svg>`: 24×24 viewBox, `stroke="currentColor"`, stroke 1.5, `aria-hidden="true"`. Its part sizes it. A slot or node overrides the name (vocabulary, Icons).
- Livewire falls back to blade-icons for names outside the registry, so `o-*` and `fa-*` names keep rendering during the migration.
- **Registered bodies are trusted markup.** Every stack injects them as HTML, so `registerIcons` (and Livewire's registry) check an allowlist: only `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse` and `g`, and no event handlers, `href`, `style`, character references or `javascript:`/`vbscript:`/`data:` URLs (`isSafeIconBody`). Never register user or CMS input. The registry is one store per page (`Symbol.for`), so the CJS and ESM builds share it.
- **The Lucide notice ships with the set.** `icons/LICENSE-lucide.txt` (ISC, plus MIT for the Feather-derived icons) travels with `lucide.json` wherever it is copied.

**Why.** The vocabulary made string names portable across stacks, and the visual-regression gate compares pixels across them, so all three need one source for the SVGs. `behavior` is the runtime package every stack already loads, and Livewire already copies its build. Shipping all of Lucide would cost every bundle hundreds of icons; a small default set plus registration keeps the brand book's Lucide look and lets any open-licensed 24px set be swapped in.

## D-018: Form fields share one anatomy and route attributes to the native control

**Decision.**

- **One anatomy.** Input, Select and Checkbox render a field root (`.apui-input`, `.apui-select`, `.apui-checkbox`) holding `label`, `control` (the native element), `hint` or `description`, and `error`. Input and Select draw the border on a `box` part around the control, its icons and its addons. `field.css` holds the shared rules; later form components (Textarea, DatePicker, Combobox) reuse it.
- **Attributes go to the control.** `class` goes to the root, and every other attribute (`wire:model`, `name`, `autocomplete`, `aria-*`) goes to the native control, so `wire:model` binds natively with no Alpine. The Blade parity kit counts a native `<input>`, `<select>` or `<textarea>` that receives `$attributes` as `wire:model` binding.
- **Select is the native element.** It is the first control with options, and the platform supplies the listbox, keyboard and screen-reader support. A searchable or rich listbox is the Combobox family (#54), on Zag (D-015). This takes Select off D-015's list of engine widgets.
- **Checkbox reports `checked-change`**, spelled `wire:model`, `onCheckedChange` and `update:checked` (`v-model:checked`). `value` stays the native submitted value, not the state. Its CSS reads the native `:checked`, so the box follows a click before a deferred `wire:model` round trip re-renders `data-state`.
- **The gates force pseudo-states on the control.** A field's root is a wrapper, so `:hover`, `:focus-visible` and `:active` are forced on its `[data-part="control"]` instead, where the browser puts them. The fixtures also render every non-default `surface` once (D-006).

**Why.** Five copies of label, hint and error markup is where form components drifted before (#3). Sending attributes to the native control is what Livewire, React and Vue users expect from a text field, and it keeps `wire:model` modifiers (`.live`, `.blur`) working. A native Select is accessible and small, and leaves the custom listbox to the component built for it instead of growing two.

## D-019: Overlays put the root class on the panel, keep Zag's part names, and render in place for the gates

**Decision.**

- **The root class goes on the panel.** `.apui-dialog` and `.apui-dropdown-menu` are Zag's `content` part, the element the spec draws, so the manifests' `root` part and `content` part are the same element. The trigger, backdrop and positioner are parts around it. Toast's root is the toast itself.
- **Spec names settle against Zag's (D-015).** Dialog: scrim → `backdrop`, root → `content`, close → `closeTrigger`, plus `positioner` and `trigger`. DropdownMenu: label → `itemGroupLabel`, text → `itemText`, check → `itemIndicator`, plus `itemGroup`, `positioner` and `content`; `icon` and `shortcut` are ours. Toast: close → `closeTrigger`; the region is Zag's `group` and the toaster's action button its `actionTrigger`, both rendered by the toaster, not by a Toast on its own, so they aren't in the Toast manifest.
- **Manifests name parts in camelCase; Zag writes kebab-case** (`data-part="close-trigger"`). The parity checks, TypeScript and PHP, compare the two as kebab-case, and look for parts in the whole render, since an overlay's trigger, backdrop and positioner sit outside the panel.
- **Binding spellings need the bound prop.** `value-change`, `open-change` and `checked-change` become `wire:model`, `update:modelValue`, `update:open` and `update:checked` only when the component has `value`, `open` or `checked`. DropdownMenu's `checked-change` reports an item (`{ value, checked }`), so it stays `checked-change` in Livewire and Vue; Toast has no `open`, so its close button's `open-change` stays `open-change`.
- **A root can take another role in some states.** The manifest's `a11y.roles` lists them (Toast: `alert` for errors), and the gate accepts them.
- **Built-in labels are props.** The icon-only close buttons take `closeLabel` (Dialog `Close`, Toast `Dismiss notification`), so React and Vue apps can translate them; Livewire defaults them through `__()`.
- **DropdownMenu's scope is `dropdown-menu`.** Zag scopes its menu `menu`, which is the navigation Menu's scope here, so the widget definition renames it through `rescope()`. Zag finds the menu's elements by id; only its fallbacks for several triggers on one menu query by scope, so a DropdownMenu has exactly one trigger.
- **Overlays take `portal`** (default true): `x-teleport`, a React portal or Vue Teleport to the body. The fixtures render them with `open: true, portal: false` (and `modal: false` for Dialog), so every case is in `#apui-fixture`, the server renders it for the parity checks, and open dialogs on one sheet don't fight over focus.
- **The harness puts overlay parts in the case.** A positioner sits in flow under its trigger and a backdrop fills the case behind it, as the spec's previews show them (`HARNESS_CSS`, with `!important` over the machines' inline positioning). Every stack gets the same rule, so the comparison is still between the components' own CSS.
- **Toasts are created from data, the same in every stack.** `createToaster()` wraps Zag's store with the design system's defaults (bottom-end, 8px gap, 5000ms, at most 5). `color` maps onto Zag's `type`, and `error` makes a toast an alert; `duration: 0` and an action keep a toast on screen. Duration is a toaster option, not a Toast prop, since a Toast rendered on its own (docs, fixtures, inline status) is static. Livewire's toaster listens for a `toast` browser event, so `$this->dispatch('toast', title: …)` shows one, and `ApuiBehavior.toast()` does from JavaScript.

**Why.** Rooting the class on the panel keeps the spec's CSS and the machine's parts on one element, so nothing wraps the panel only to carry a class. Renaming Zag's parts would mean rewriting its connect output and DOM queries for every widget, which is the cost D-015 avoided. Rendering overlays in place for the gates is the only way to compare them pixel for pixel and to read them from server markup; the harness rule keeps that out of the components.

## D-020: Combobox is one family on the field anatomy; Tags is its `multiple` + `allowCreate` mode

**Decision.**

- **Choices and ChoicesOffline become Combobox** (#54), on Zag's combobox machine (D-015). Filtering is local by default, by label, ignoring case and accents. `remote` hands the search to the app (`search-change`, and in Livewire a `search-model` set after `debounce`) and shows the options it's given. There's no non-searchable mode: a short list without search is Select (D-018).
- **Tags is not a component.** It's Combobox with `multiple` and `allowCreate`. Chosen values render as chips (`chip`, `chipRemove`); Backspace in the empty input removes the last one and announces it through a `status` live region; `max` caps the count. "Create …" is offered for text that matches no option or chosen value, ignoring case and accents, and choosing it fires `create`. `allowCreate` is the spec's name; the engine's `allowCustom` (accept free text with no option) is a different behavior and stays an engine option.
- **Combobox uses the field anatomy (D-018), which wins over D-019's "keep Zag's names" for field parts.** The root `.apui-combobox` is the field, not the panel. Zag's `control` and `input` render as `box` and `control` through `repart()`, a normalize proxy like `rescope()`: Zag finds the combobox's elements by id and its options by `role=option`, never by part. Its other parts keep Zag's names: `content` (spec listbox), `item` (option), `itemText`, `itemIndicator`, `trigger`, `clearTrigger`, `positioner`.
- **Built-in strings are props** with `{search}`, `{value}`, `{label}` placeholders (Livewire passes them through `__()` with `:search`, `:value`, `:label`). Matches are marked in `<mark data-part="mark">`: weight and underline, never color alone.
- `value` is a string or null, or an array with `multiple`. `wire:model` entangles it. With `name`, hidden inputs submit the value in a plain form.
- Livewire's `choices`, `choices-offline` and `tags` stay in 3.0 as deprecated aliases. The old Choices was multiple by default; the upgrade rules say so.

**Why.** The three Livewire components shared one option API and differed only in where filtering happened and whether values were chips. The Tags spec is "built from Combobox", and a second component would duplicate the listbox, keyboard and chip code in three stacks. The field anatomy is what D-018 asked later form components to reuse, and the validator already treats `input` as a rename of `control`.

**Known limit.** Zag's result-count announcement is English; Livewire translates it, React and Vue take it as a prop.

## D-021: DateTime is DatePicker's `time` mode

**Decision.**

- **One component.** DateTime ships as `DatePicker` with `time`: a time list (`role=listbox`, every `step` minutes) beside the month, and values that carry the time. Time mode takes single dates only. Livewire keeps `datetime` (rendering the time mode) and `datepicker` as deprecated aliases of `date-picker`.
- **Values are ISO 8601 strings in every stack**: `2026-11-12`, `2026-11-12T11:00`, and an array of two with `mode="range"`. `wire:model` binds them through `$wire.entangle()`; hidden inputs submit them under `name` (`name[]` for a range).
- **Typing always works.** The text field takes a numeric pattern, the locale's by default or `format`. Month and weekday names come from `Intl` in `locale`.
- **The root class is on the field**, like Combobox (D-020): a DatePicker is a form field whose popover is an aid, so D-019's panel rule doesn't apply. The panel is the `content` part. Zag's `control` and `input` render as `box` and `control` through `repart()`; the calendar parts keep Zag's names (spec grid → `table`, weekday → `tableHeader`, day → `tableCellTrigger`, month → `rangeText`).
- Livewire renders the month on the client from the widget's state, inside a `wire:ignore` positioner.

**Why.** The spec draws DateTime with DatePicker's root class and parts, plus a time column. A second component would duplicate the machine, the CSS and three stacks of code for one column.

## D-022: Spotlight composes the dialog and combobox machines

**Decision.**

- Spotlight has no machine of its own. Zag's dialog is the overlay and Zag's combobox the search, its listbox open whenever the dialog is. Escape and outside clicks reach the dialog.
- Both machines' parts carry the `spotlight` scope. Where their names collide (`trigger`, `positioner`, `content`), the dialog keeps Zag's (D-019: `content` is the root) and the combobox's take the spec's: `search` (Zag `control`), `query` (`input`), `results` (`content`).
- Result-count announcements live inside the panel, so a modal's `aria-hidden` doesn't silence them.
- Livewire searches three ways: `groups` filtered in the browser, `remote` with `search-change`, or a JSON `url`, which defaults to the 2.x `artisanpack.spotlight` route because a palette usually sits in a layout outside any Livewire component.
- Recent choices in `localStorage` are opt-in (`recent`), so nothing about what someone searched for is kept on the device unless the app asks for it.
- React and Vue export `Spotlight`; `SpotlightSearch` stays as a deprecated alias.

**Why.** Rebuilding the focus trap, dismissal, active descendant and announcements for one component would duplicate two machines that are already tested (D-015).

## D-023: The navigation Menu is a list of links with disclosure sub-menus; Tabs is an engine widget

**Decision.**

- **Menu is not an engine widget.** It's a nav landmark of links, not an ARIA `menu`: Zag's menu machine is a popup `role=menu`, which is wrong for site navigation (DropdownMenu keeps it, D-019). A sub-menu is the disclosure pattern: a button with `aria-expanded` and `aria-controls` toggling a list that is `hidden` while closed. A sub-menu holding the current page renders open. Livewire keeps the open state in Alpine with `wire:ignore.self`, so a morph keeps what the person left. This takes Menu off D-015's list.
- **Tabs is an engine widget** on `@zag-js/tabs`, with automatic or manual activation and arrow keys that follow the text direction. The spec's `panel` is Zag's `content`. Tabs `variant` is the spec's `segmented` · `underline`.
- **Composition is the base and data is a convenience** (vocabulary), in all three stacks: Tabs and `tab`/`Tab` with `tabs`, Menu and `menu-item`, `menu-sub`, `menu-title`, `menu-separator` with `items`, Navbar and `navbar-item` with `links`, Steps and `step` with `steps`. Data renders before composed children.
- Navbar's parts are the spec's `brand`, `links`, `link`, `search` and `actions`. On a narrow bar the links scroll sideways. Livewire `nav` stays as a deprecated alias of `navbar`.
- The spec's Menubar isn't built in this wave.

**Why.** A navigation list read as an application menu makes screen readers announce menu semantics and swallow arrow keys, which is the wrong model for links. Tabs is the one navigation widget with the roving focus and selection a machine is for.

**Extended by [D-031](#d-031-appshells-navigation-is-a-menu) and [D-040](#d-040-timeline-follows-the-composition-rule):** AppShell's navigation is a Menu, and Timeline follows the composition rule.

## D-024: Router links plug into navigation items without a component prop

**Decision.**

- **React:** link items take `renderLink` (Breadcrumbs items, Menu items and `MenuItem`). It receives the part's props, which the router's link spreads, so the markup matches a plain item. It's used only for an enabled item with an `href`.
- **Vue:** a wrapper provides the router's link component through `MENU_LINK_KEY` (`provide(MENU_LINK_KEY, Link)`); `MenuItem` renders it in place of the `<a>` with the same attributes. Breadcrumbs has a scoped `link` slot.
- **Livewire** uses `navigate` (`wire:navigate`), on by default as in 2.x, for internal links only: off-site, `#`, `mailto:` and new-tab links load normally (`SafeUrl::navigable()`). `:navigate="false"` turns it off, and the 2.x `no-wire-navigate` still does, deprecated.
- `react-laravel` and `vue-laravel` wrap these for Inertia (`InertiaMenu`, `InertiaBreadcrumbs`) and keep their 2.x item shapes.

**Why.** A link component isn't part of the component's API: it's how an app routes. Keeping it out of the declared props keeps the manifest the same in every stack, and lets Inertia, Vue Router or a plain `<a>` render identical markup.

## D-025: Form wave consolidations: SelectGroup, Radio and `group`

**Decision.**

- **SelectGroup is Select with option groups.** Select's `options` accepts `{ label, options }` entries, rendered as native `<optgroup>` in every stack. Livewire's `select-group` is a deprecated alias. The spec's "attached controls that share an edge" half belongs to Input's `prepend`/`append`, not to Select.
- **There is no standalone Radio.** Radios are RadioGroup parts (`item`, `box`, `control`, `indicator`, `itemText`, `itemDescription`), scoped `radio-group`, not the spec's shared `choice` scope: parity finds parts by the component's own scope.
- **RadioGroup `variant` is `default` · `cards` · `segmented`.** `segmented` replaces Livewire's `group`; the spec doesn't draw it, so it's built from Button's tokens.
- **CheckboxGroup reuses the pilot Checkbox** for its items and select-all (mixed state).
- **File** keeps its name in every stack (vocabulary rule 5); Vue's `FileUpload` is a deprecated alias.

**Why.** The platform renders option groups accessibly with no new component, and the spec says SelectGroup is "built from Select". A shared `choice` scope would hide the items from the parity gate.

## D-026: ColorPicker is an engine widget

**Decision.**

- ColorPicker joins D-015's engine widgets, on `@zag-js/color-picker`. The spec's popover needs a 2D area and channel sliders with pointer and keyboard handling, which the machine supplies for all three stacks.
- The root class is on the field (as in D-020 and D-021). The spec's swatch is Zag's `trigger`; the popover is `positioner` + `content`; the area, sliders, swatches and eyedropper keep Zag's names. The text value (`control`) stays outside the popover, so a color can always be typed.
- Values are text in `format`: `hex` (default), `rgb`, `hsl` or `oklch`. Zag's color utilities don't do OKLCH, so the widget converts sRGB ↔ OKLab ↔ OKLCH itself, clipped to the sRGB gamut. `alpha: false` drops the opacity slider.
- Zag mirrors the area and sliders in RTL but doesn't swap ArrowLeft and ArrowRight, so the widget does. Zag's English labels are replaced by translatable props. The eyedropper is hidden where the browser has no `EyeDropper`.

**Why.** A native `<input type=color>` can't draw the spec's picker, and an in-house area and sliders would be one more machine to keep at parity.

## D-027: A field with several controls binds through `x-modelable`

**Decision.**

- A field with one native control keeps D-018: every attribute but `class` goes to the control, and `wire:model` binds natively.
- A field whose value spans several native controls (Range with `dual`) puts `wire:model` on its root with `x-modelable`, holds the value in Alpine, and passes the other attributes to each control. The parity kit counts `x-modelable` as `wire:model` binding.
- Alpine state that mirrors a natively bound control (Textarea's counter, Password's strength meter, Pin's cells, Range's fill) re-reads the control after each Livewire commit, because a server change sets `el.value` without an input event.

**Why.** Two controls can't share one native `wire:model`. `x-modelable` is how Livewire binds a composite value, and keeping the other attributes on the controls keeps `name`, `aria-*` and modifiers where people expect them.

## D-028: Form helpers that aren't machines live in `behavior/form`

**Decision.**

- Signature, RichTextEditor and CodeEditor aren't Zag machines. Their logic (drawing on a canvas, sanitizing and converting rich text, indenting code) lives once in `@artisanpack-ui/behavior`'s `src/form`, with Chromium tests. Alpine registers `apuiSignature`, `apuiRichTextEditor` and `apuiCodeEditor`; React and Vue call the helpers directly. This amends the behavior README's "engine widgets only".
- RichTextEditor is the D-003 exception: Livewire runs TinyMCE under the design-system toolbar when the page loads it and the built-in editor otherwise; React and Vue use the built-in editor. The manifest records the difference. Output is `html` or `markdown`.
- Every Signature mode (drawn, typed, uploaded) produces a PNG data URL, so `value` has one shape.
- CodeEditor is a textarea with code keys (indent, outdent, line numbers); it has no syntax highlighting, and its content stays LTR (D-004).

**Why.** Three hand-written copies of a signature pad and a sanitizer are where the stacks drifted before. One tested implementation in the package every stack already loads keeps them identical, which the cross-stack gate checks pixel for pixel.

**Extended by [D-037](#d-037-the-livewire-only-components-as-built-streamablecontent-and-imagelibrary) and [D-038](#d-038-data-display-helpers-live-in-behaviordata):** ImageLibrary's client logic, and the data-display helpers in `behavior/data`.

## D-029: Drawer, Popover and Tooltip draw their own arrow and take the author's control as the trigger

**Decision.**

- **Drawer runs Zag's dialog machine, rescoped `drawer`** (as DropdownMenu is, D-019). Its parts are `trigger`, `backdrop` (spec scrim), `positioner`, `content` (the root `.apui-drawer`, D-019), `title`, `description`, `closeTrigger`, `handle`, `header`, `body` and `footer`. `side` is `end` (default) · `start` · `bottom`, written as `data-side`. `bottom` is the spec's sheet: the same root with a `handle` part, not a separate `.apui-sheet`. Drawer and Popover use Dialog's `open` semantics.
- **Popover and Tooltip keep Zag's names and scopes.** Popover: `trigger`, `positioner`, `content` (root), `arrow`, `title`, `body`, `actions`; it opens on click as a non-modal dialog. Tooltip: `trigger`, `positioner`, `content` (root), `arrow`, `kbd`.
- **`placement` is one logical prop**: `top` · `bottom` · `start` · `end`, written as `data-placement`; the side the machine settles on after flipping is Zag's `data-side`. Popover aligns to `<side>-start`; Tooltip is centered. The gutter is 8px for Tooltip and 10px for Popover.
- **The arrow is drawn by CSS, not placed by the machine.** The `arrow` part is `display: contents` and a `::before` square draws it: centered on the trigger for Tooltip, and offset from the panel's start edge for Popover (24px, or 16px from the top on a side placement). Popover's `arrow` prop turns it off.
- **The trigger is the author's own control.** React clones its child, Vue clones the slot's vnode and Livewire puts the trigger attributes on the first element in the slot (`TriggerElement`), keeping its `id` and classes and joining `aria-describedby`. Text on its own is wrapped: in a `span` with `tabindex="0"` for Tooltip, and in an outline Button for Popover.
- **Tooltip** takes `content` (React's `tip` and Vue's `text` are renamed), `placement`, `delay` (400ms on hover, none on focus), `size` (`md` · `lg`) and `shortcut` (keys joined by `+`, each in a `kbd` part). `open` is tri-state: unset is uncontrolled, `true` or `false` forces it, and `wire:model` or `v-model:open` binds it. It stays open while the pointer is on it and closes on Escape (WCAG 1.4.13), and only one shows at a time.
- **Tooltip props on other components are gone.** Livewire's `tooltip`, `tooltipLeft`, `tooltipRight`, `tooltipBottom` and `tooltipPosition` (Button, Stat and others) become a `<x-artisanpack-tooltip>` around the component, and the raw DaisyUI `class="tooltip" data-tip="…"` becomes `<x-artisanpack-tooltip content="…">`. The upgrade rules map them.

**Why.** A machine-placed arrow can't match the Livewire server render, and the CSS tests ban the `!important` that overriding its inline styles would need. Wrapping the trigger in an element of our own would nest interactive controls and move `aria-describedby` off the control people focus. A tooltip prop on every component would repeat the trigger logic in each of them.

## D-030: Accordion and Collapse are engine widgets

**Decision.**

- Accordion and Collapse join D-015's engine widgets, on `@zag-js/accordion` and `@zag-js/collapsible`.
- **Accordion keeps the spec's part names** through `repart()` (D-020): Zag's `itemTrigger`, `itemIndicator` and `itemContent` render as `trigger`, `chevron` and `content`, beside `item` and `title`; Zag finds triggers by `data-controls`, not by part. The spec's `heading` is the vocabulary's `title`, rendered at `headingLevel`. The spec's `type` is the `multiple` boolean, `collapsible` lets the last open item close, and `value` is the array of open items (`defaultValue` is React's uncontrolled form). `variant` is `default` · `separated` · `flush`.
- Accordion's children are `accordion-item` / `AccordionItem` (the vocabulary's `{parent}-item` rule), with `items` as the data convenience. React and Vue `Collapse` children of an Accordion become `AccordionItem`.
- **Collapse runs the collapsible machine rescoped `collapse`**, its `indicator` rendered as `icon`. Its parts are `trigger`, `icon`, `content` and `fade`; the trigger text is `label` (`openLabel` while open). `variant` is `section` · `read-more`. Read-more clamps through the machine's `collapsedHeight` (`--apui-collapse-clamp-height`, 64px), so the hidden text stays in the accessibility tree.

**Why.** The machines give the ARIA, ids and arrow keys in all three stacks from one definition. Keeping the spec's part names keeps the spec's CSS on the parts it draws.

## D-031: AppShell's navigation is a Menu

**Decision.**

- AppShell is the page frame: its parts are `skipLink`, `sidebar`, `brand`, `footer`, `collapseTrigger`, `main` and `content`, and its slots `brand`, `sidebar`, `header` and `footer`.
- **The spec's navigation section, item and badge are Menu's title, item and badge** (D-023), placed in the `sidebar` slot. AppShell draws no navigation of its own.
- `collapsed` shrinks the sidebar and its Menu to icons; `collapsible` adds a `collapseTrigger` button with `aria-pressed` and a `collapsed-change` event. `sidebarWidth` and `gutter` size the frame; `skipLabel` and `collapseLabel` are translatable.
- Livewire `main` and React/Vue `Sidebar` stay as deprecated aliases.
- There's no mobile drawer at 1.0: below 48rem the sidebar stacks above the content. A drawer mode is a follow-up.

**Why.** Menu already draws the spec's pills, current page and disclosure sub-menus. A second navigation list inside AppShell would duplicate it in three stacks.

## D-032: Grid and Stack are token-driven layout primitives in every stack

**Decision.**

- Grid and Stack ship in all three stacks as minimal primitives with no spec of their own. Livewire gets `grid` and `stack`; `widget-grid` is a deprecated alias of `grid`.
- **Grid:** `columns` (1 to 12, `data-columns`), or `minItemWidth` (`--apui-grid-min-item-width`) for as many columns as fit; `gap`; `align` and `justify`. React and Vue's `cols`, `colsSm` to `colsXl`, `gapX` and `gapY` are dropped: responsive columns come from `minItemWidth`.
- **Stack:** `orientation` (`vertical` · `horizontal`, replacing `direction`, which is kept deprecated), `gap`, `align`, `justify` and `wrap`.
- `gap` takes a space-scale step (`0` to `16`, `data-gap`) in both, so a gap means the same `--apui-space-*` value everywhere.

**Why.** Tailwind is optional (D-011), so an app without it still needs a grid and a stack, and the system's own compositions (a row of Stats, an EmptyState's actions) need one gap scale with one spelling.

## D-033: Divider replaces `separator`

**Decision.**

- Livewire's `separator` becomes `divider`, kept as a deprecated alias; `vertical` becomes `orientation`.
- A plain horizontal Divider is an `<hr>`. A vertical or labelled one is a `div` with `role="separator"`, named by its `label`. `decorative` hides it from assistive technology. `align` (`start` · `center` · `end`) places the label (React and Vue's `labelPosition`); `strength` is `subtle` · `strong`.
- The 2.x loading bar (`progress`, `target`) is dropped: that's Progress's job. `color` and `image` are dropped.

**Why.** A rule that doubles as a loading indicator has two roles in one element. Progress already announces loading properly.

## D-034: Loading, Progress, ProgressRadial and Alert

**Decision.**

- **Loading** has one root `.apui-loading` with `role="status"`, one `indicator` part and a `label` (default "Loading", visually hidden). `variant` is `spinner` · `dots`; `overlay` (`data-overlay`) covers the nearest positioned ancestor; `delay` (300ms, through a private custom property) keeps quick loads from flashing a spinner.
- **Progress** puts `role="progressbar"` and `aria-value*` on the root (no `aria-valuenow` while `indeterminate`), named by `label` (`aria-labelledby`) or `aria-label`. `segmented` renders `max` `bar` parts with `data-done` instead of a separate segments part; `valueText` replaces the shown and announced value. React's `showValue` is dropped.
- **ProgressRadial stays its own component**, not a Progress variant. `size` and `thickness` are numbers in pixels; the ring mirrors in RTL; it takes `label`, `valueText`, `hideValue`, `indeterminate` and `max`. It's new to React and Vue.
- **Alert dismisses itself.** It has no `open` prop: `dismissible` adds a `closeTrigger` (the spec's close, labelled by `closeLabel`, default "Dismiss") that hides the alert and emits `open-change` with `false`. The root is `role="alert"` for `color="error"` and `role="status"` otherwise. `surface` is `default` · `glass`. React and Vue's `visible` and `onDismiss` become the built-in dismissal and `onOpenChange`; Livewire's `shadow`, glass tints and `colorAdjustment` are dropped.
- Alert, EmptyState and ErrorState fill `description` from the default slot.

**Why.** One root class per component, as the manifest requires, and the parity gate renders every part at once, so a Loading with two indicator elements or a Progress with a separate segments part couldn't be compared. A radial ring has its own anatomy (an SVG track and bar) and sizing, which a Progress variant would only hide behind conditionals.

## D-035: Soft status surfaces get their high-contrast edge from a theme token

**Decision.**

- A new semantic theme token, `border.soft-edge-width` (`--apui-border-soft-edge-width`), is `0` in light and dark and `1px` in high contrast.
- Soft Badge and soft, non-glass Alert keep the spec's transparent border and draw `outline: var(--apui-border-soft-edge-width) solid <tone border>` with `outline-offset: calc(-1 * var(--apui-border-width))`, so the outline lies over the border. Light and dark match the spec, with no edge.
- No component CSS reads `data-theme`. Other soft-tinted surfaces use the same token.

**Why.** In high contrast a soft tint alone sits too close to the page to mark the component's edge. A `[data-theme='high-contrast']` rule in a component would break the convention that themes only reassign tokens, and wouldn't follow a theme switched on a subtree or a preset. A theme-mode token keeps the difference where every other theme difference lives.

## D-036: EmptyState and ErrorState share one anatomy

**Decision.**

- EmptyState and ErrorState have their own roots (`.apui-empty-state`, `.apui-error-state`) and scopes, and share one stylesheet. Parts: `icon`, `title`, `description`, `actions`, plus ErrorState's `numeral` (404 on `not-found`) and `code`.
- `headingLevel` (1 to 6, default 3) sets the title's heading. EmptyState `variant` is `first-use` · `no-results` · `cleared`; ErrorState's is `request` · `offline` · `not-found` · `forbidden`.
- ErrorState is `role="alert"`; `focusTitle` moves focus to the title when it renders in place of content.
- React and Vue `ErrorDisplay` stays as a deprecated alias of ErrorState. React and Vue EmptyState's `heading` and `headingAs` become `title` and `headingLevel`. Skeleton, EmptyState and ErrorState are new to Livewire.

**Why.** The two differ in tone and role, not in layout, and they pair in the vocabulary. A heading level prop keeps the outline right wherever the state renders.

## D-037: The Livewire-only components as built: StreamableContent and ImageLibrary

**Decision.**

- **StreamableContent** ships in Livewire only (D-003): its manifest marks React and Vue `false` and gives the reason under the Livewire stack's differences. Its parts are `status` (`role="status"`), `stopTrigger` (dispatches `stop`), `content` (`aria-live="polite"`, `aria-busy` while streaming), `caret` and `actions`; `state` is `waiting` · `streaming` · `done` · `error` · `stopped`. The 2.x `tag`, `prose`, `placeholder` and `showCursor` are removed.
- **ImageLibrary** ships in Livewire only and keeps 2.x's `WithMediaSync` contract, so existing pages work: `wire:model` names the uploads, `wire:library` the collection, and upload, replace, remove, reorder and `refreshMediaSources` still call the trait. Crop runs Cropper.js inside the design system's Dialog; alt text edits `library.<key>.alt`. It has no dependency on `media-library`.
- ImageLibrary's client logic is `apuiImageLibrary` in `@artisanpack-ui/behavior` (as D-028's helpers are). It emits `selection-change` and `insert`, not `value-change`, because `wire:model` already names the uploads. `withDragDrop` becomes `droppable`, `dragDropClass` becomes `classes.dropzone`, and `preview` becomes `assets`.

**Why.** Both are tied to Livewire transports (`wire:stream`, Livewire uploads), as D-003 records. Building them as the exceptions they are, with manifests that say so, keeps the gates honest about what ships where.

## D-038: Data-display helpers live in `behavior/data`

**Decision.**

- Sparkline and Diff have no machine. Their logic lives once in `@artisanpack-ui/behavior`'s `src/data` (`sparklineGeometry`, `sparklineLabel`, `diffText`, `splitRows`, `wordDiff`), used directly by React and Vue. This extends D-028 to data display.
- Livewire ports them to PHP (`SparklineGeometry`, `DiffBuilder`) with the same formulas and tie-breaking, and renders the SVG and the diff table on the server, so `wire:poll` redraws them with no script.
- No stack loads a chart or diff library: Livewire's ApexCharts sparkline and diff2html are gone.
- **Sparkline** takes `data`, `variant` (`line` · `area` · `bar`; 2.x `type` and the spec's `kind`), `width`, `height` and `label`. **Diff** takes `oldContent` and `newContent` (Livewire `old`/`new`, Vue `before`/`after`), `view` (`unified` · `split`), `wordLevel` and `context`, renders hunks with word-level `ins` and `del`, and keeps its code LTR (D-004) while the header mirrors. Copy and view toggles go in the `actions` slot; they aren't built in.

**Why.** Pixel parity across stacks needs one geometry, and a server-rendered Livewire SVG is the only way a polled component redraws without client code. One tested implementation in the package every stack loads keeps them identical.

## D-039: Stat and KpiCard; StatGroup is dropped

**Decision.**

- **Stat** takes `label` (2.x `title`), `value`, `unit`, `icon`, `delta`, `change`, `trend` (`up` · `down` · `flat`), `description` (2.x `changeLabel`), `size`, `color`, `emphasis` and `bare`. `change` as a percentage sets `trend` when it's unset. The delta's direction is hidden text from `upLabel`, `downLabel` and `flatLabel`, and its arrows don't mirror in RTL. Stat's tooltip, layout, glass, sparkline and count-up props are dropped.
- **KpiCard is its own component built from Stat**, not a Stat option: the root is `.apui-card.apui-kpi-card`, its stat comes in one `stat` object, and it composes Sparkline (`area`) and a small Progress for `target`. The spec's `trend: number[]` is `sparkline`, because `trend` is a direction on Stat. 2.x's flat props move into `stat`, and `sparklineData` becomes `sparkline`.
- **StatGroup is dropped**: a row of stats is a Grid (D-032). React's `StatGroup` is removed with no alias.

**Why.** A KPI card is a card with a stat, a chart and a target, which a Stat layout option would only reach through a pile of conditionals; building it from Stat keeps one stat anatomy. A group component added nothing a Grid doesn't do.

## D-040: Timeline follows the composition rule

**Decision.**

- Timeline follows D-023: composition is the base and `items` a convenience. Livewire gets a `timeline` parent for its 2.x `timeline-item`; React and Vue add `TimelineItem` (Vue's data type becomes `TimelineItemData`).
- Items are `li` elements with `marker`, `head`, `time` (2.x `subtitle`), `body` and `card` parts. Markers are decorative. `variant` is `icon` · `dot`; `dot` drops the icons.
- React and Vue's `vertical`, `compact`, `snap` and `pending` are removed.

**Why.** Livewire had only the item, composed by hand into whatever list the author wrote, which axe rejects when it isn't a list.

## D-041: ImageSlider is a carousel widget; ImageGallery's lightbox is a dialog

**Decision.**

- **ImageSlider** runs a carousel widget on `@zag-js/carousel`, added to D-015's list. `carouselDefinition(scope)` is rescoped per component, so Carousel (#65) reuses it. It keeps Zag's parts: the dots are `indicatorGroup` and `indicator` (with `aria-current`), the counter is `progressText`, the arrows `prevTrigger` and `nextTrigger`, plus `viewport`, `itemGroup`, `item` and `autoplayTrigger`. Autoplay pauses on hover and focus. 2.x `autoPlay` and `autoPlayInterval` become `autoplay` and `interval`.
- **ImageGallery's lightbox** is Zag's dialog machine rescoped `image-gallery`: `backdrop`, `positioner`, `content` (`.apui-lightbox`), `title`, `trigger`, `image`, `prevTrigger`, `nextTrigger`, `thumbs`, `thumb` and `download`, with the shown image as adapter state. `lightbox` (2.x `enableLightbox`) is on by default. The PhotoSwipe hook is removed; ImageSlider has no lightbox.
- The shown image or slide is `index`, with `index-change`, not `value`: nothing is being chosen.
- Livewire renders the carousel's layout styles on the server, so the slider lays out before Alpine runs.
- ImageGallery and ImageSlider ship in all three stacks; React and Vue get `useLightbox` and `useCarousel`.

**Why.** A slider is a carousel, and one widget for both keeps their keyboard and announcements identical. A lightbox is a modal dialog, which D-019's machine already covers. D-019 keeps Zag's names.

## D-042: Table has one `table` scope

**Decision.**

- Table's parts carry one `data-scope="table"`, replacing the spec's `table-grid` scope and `.apui-table-grid` class. The manifest names parts in camelCase (`headCell`, `expandTrigger`), the markup in kebab-case, as D-019 does.
- The root is a `div` around the `<table>`, so classes and attributes move off the `<table>` element.
- `density` is `compact` · `default` · `comfortable`; compact steps the type down to `body-sm` through a `[data-density='compact']` rule, since density has no type token. `--apui-table-max-block-size` bounds the scroll area for `stickyHeader`.
- The empty row isn't a manifest part (`td[data-empty]`): the fixture can't render rows and the empty state at once. Empty always shows the empty state.
- Selection is `value` with `value-change`, sorting `sortBy` (`{ column, direction }`) with `sort-change`, expansion `expanded` with `expanded-change`; `selectable` and `expandable` combine. Livewire keeps `paginated`, `perPage` and `perPageValues`. Livewire's virtual scroll, export toolbar and events, `striped`, `noHover`, `containerClass` and header glass are removed; React and Vue keep their 2.x names as deprecated aliases.

**Why.** Parity reads parts by the component's own scope, as with D-025's radios. A second scope for the grid would hide its parts from the gate.

## D-043: Heading and Text; ListItem lives in a List

**Decision.**

- **Heading's `level` and `size` are separate.** `level` (1 to 6, default 2; 2.x defaulted to 1) sets the element, `size` the look and defaults to the level; both are data attributes. `eyebrow` renders as a sibling `<p>`, not inside the heading.
- **Subheading is Text with `size="lead"`.** Livewire `subheading` is a deprecated alias: 2.x rendered a paragraph, not a heading. Text takes `as`, `size`, `tone`, `weight`, `truncate` and `clamp`.
- **ListItem is a row in a List.** In a List (`.apui-list`, Livewire `list`, React and Vue `List`) it's an `li`; on its own a `div`. `variant` (`plain` · `bordered` · `divided`) and `ordered` belong to the List.
- `href` or `interactive` turns the title into a stretched link or button, so the row is one target while `trailing` stays clickable. `selected` sets `data-selected` and `aria-current`; `disabled` sets `aria-disabled` on the row. 2.x `link` becomes `href`; `item`, `value`, `subValue` and `avatar` still fill the row, deprecated.

**Why.** One `h1` per page and a correct outline need the level to be independent of the look. The spec frames rows in `.apui-list[data-variant]`; an `li` outside a list fails axe, a clickable `li` isn't operable by keyboard, and `aria-selected` isn't valid on an `li`.

## D-044: UserMenu composes DropdownMenu; Avatar colors initials by name

**Decision.**

- **UserMenu is a DropdownMenu** (D-019): the panel is `.apui-dropdown-menu.apui-user-menu`, and its trigger shows an Avatar. The workspace and theme pickers are radio items with prefixed values (`workspace:<id>`, `theme:<theme>`), reported as `workspace-change` and `theme-change`; other items fire `select`, Log out with the value `logout`. `hideTheme` replaces `showTheme` (no `show*` booleans). `logoutAction` is Livewire's: Log out posts to it through a hidden form with the CSRF token. Livewire `profile` is a deprecated alias.
- **Avatar's initials color is a stable hash of `name`**: the sum of its code points mod 7, over `primary`, `secondary`, `accent`, `success`, `warning`, `error` and `info`. Without a name it's neutral; `color` overrides the hash. Initials are the first letters of the first and last words.
- The status joins the accessible name ("Name (Online)") through a translatable `statusLabel`. The image layers over the initials, so a failed image falls back with no script. 2.x `image` and `placeholder` become `src` and `name`. Avatar groups are `avatar-group` / `AvatarGroup`.

**Why.** A user menu is a dropdown menu with a richer header; composing it reuses DropdownMenu's machine and keyboard. A hash gives the same person the same color in every stack and on every render, with no stored state.

## D-045: Chart draws its own SVG from shared geometry

**Decision.**

- Chart (`bar` · `line` · `area` · `donut`) is drawn from `chartGeometry` in `@artisanpack-ui/behavior`'s `src/data/chart.ts`, used directly by React and Vue. Livewire ports it to PHP (`ChartGeometry`) and renders the SVG on the server; shared vectors prove the two produce the same numbers. This extends D-038 to charts: no stack loads ApexCharts, and `ChartThemes` is removed.
- The root is `.apui-card.apui-chart` with `data-type`. Parts: `header`, `title`, `description`, `actions`, `legend`, `swatch`, `body`, `plot`, `grid`, `axis`, `mark`, `line`, `area`, `point`, `crosshair`, `dot`, `value`, `tooltip` and `table`. Series take `--apui-chart-1…6` in order through `data-series`.
- The default viewBox is 520×220, the donut 160 (radius 64, inner 44). The plot scales to its container; `width` and `height` are viewBox units. Ticks are nice numbers (about five intervals, always including zero). The first series' maximum is the one labeled value.
- The plot is a named `role="group"` and stays LTR (D-004); grid, axes and labels are `aria-hidden`. Each bar, slice, or line/area category column is a focusable `role="img"` whose name carries every series' value.
- The spec's `showTable` is `tabular`, since the manifest rejects `show*` booleans; Livewire also accepts `show-table`. The legend shows for two or more series.
- 2.x Apex `options` are dropped, except that categories, `labels` and the title still fill `labels` and `title`; `pie` becomes `donut`. React and Vue `data` becomes `series` plus `labels`, and `title` is required. `data` entries may still be ApexCharts points (`{x, y}`, `[x, y]`); the first pointed series' `x` labels the categories when `labels` is empty.
- Numbers round as JS `toFixed` does on the exact double; the PHP port uses `ChartGeometry::toFixed`, never `number_format`. Standard values print up to 2 decimals, or 2 significant digits below 1; ticks print at least 2 decimals, more when the step needs them; 10 at most. Compact values use one decimal and step up a unit when rounding reaches 1,000.

**Why.** A token-themed, server-rendered SVG gives pixel parity across stacks and full theme, RTL and high-contrast control, which a canvas or Apex SVG doesn't. Sparkline already proved the approach.

## D-046: Chart tooltips are a shared DOM controller, and chart scope is limited to the spec

**Decision.**

- `attachChartTooltip(root)` in `behavior` is one controller all stacks attach (Alpine `apuiChart`). Marks carry `data-tooltip-title`, `data-tooltip-body` and `data-anchor-x/y`; the controller listens on the root only, so Livewire's morph doesn't break it. The tooltip opens on hover and focus, closes on Escape, blur or pointer leave, and is `aria-hidden` because the mark's name already says everything.
- Bars draw the first series; the donut draws the first series' positive values. There are no stacked, grouped or dual-axis charts.
- Values format with `prefix`, `suffix` and `notation` (`standard` · `compact`). Formatting isn't locale-aware, and the chart has no built-in strings: everything shown comes from props.

**Why.** A tooltip that only repeats a mark's accessible name doesn't need a state machine. The spec shows none of the larger chart types, and its "no dual axes" rule rules out the rest.

**Addendum (review).** The y axis is clamped to ±1e300 (`CHART_LIMIT`), and values beyond it draw at the limit while the tooltip and table print the real value. The tick step is at least 1e-10 (`CHART_MIN_STEP`, the smallest step the labels print), and NaN counts as 0, so any finite input gives a finite axis. A viewBox that doesn't fit the padding (width ≤ 48, height ≤ 36) uses the default 520×220. Both ports parse powers of ten from `1e…` and print values of 1e21 and above as full digits, so TS and PHP agree at any magnitude.

## D-047: Calendar date math is shared, and Livewire has two tags

**Decision.**

- `calendarModel()` in `behavior/src/data/calendar.ts` builds the month, week, day and agenda views on `@internationalized/date`; Livewire ports it to PHP (`CalendarModel`) with the same formulas and tie-breaking. Dates format through ICU skeletons in both (`yMMMM`, `EEE`, `EEEE`, `yMMMMEEEEd`, `MMMd`, `yMMMd`); times are 24-hour `HH:mm` everywhere so stacks match. `timeZone` defaults to UTC and `today` can be pinned, so fixtures are deterministic.
- Livewire keeps `<livewire:artisanpack-calendar>` as the stateful public component (view and date on the server, `goToNextPeriod`, `goToPreviousPeriod`, `goToToday`, `loadEventModal`), with event-modal-content as its internal child. It renders `<x-artisanpack-calendar>`, a stateless view that dispatches `view-change`, `date-change`, `event-click` and `create` as browser events. Parity and the gates use the x-tag. It's no longer lazy by default.
- `weekStartsOn` defaults to the locale (2.x Livewire defaulted to Monday); 2.x `sunday-start` still maps to it.

**Why.** The parity and fixture hosts render x-tags only, and a stateless grid is what React and Vue ship too. Shared math keeps week starts, overflow and multi-day spans identical.

## D-048: Calendar anatomy and accessible names

**Decision.**

- The toolbar uses Button (Today, previous and next mirrored in RTL, New event), an `h2` title with `aria-live`, and a view switcher that reuses the Tabs markup and CSS but not the Tabs widget: a tablist whose tabs control the calendar body, with roving focus (`rovingKeydown`) and manual activation.
- The body is a `role="grid"` with one tab stop and arrow keys that follow text direction; they stop at the grid's edge. Agenda reuses the grid's parts as a list (`ul`, `li`, `h3`), and an empty agenda shows EmptyState. Event details open in Dialog in every stack. React and Vue keep the roving tab stop in state (the arrow-key target for the shown view and date), not in the `tabIndex` the shared keydown helper writes, so a re-render never leaves two tab stops; Livewire's morph resets it to the server's.
- An event is a button, or a link with `href`. Its name starts with the visible time and title, followed by a visually hidden category and full date and time; each day cell starts with a hidden full date. There are no `aria-label`s on cells or events (WCAG 2.5.3). Events and "+N more" are at least 24px tall.
- A month cell shows `maxEvents` (default 2) events, then "+N more", which opens that day. Multi-day events repeat on each day, a date `end` is inclusive, and a timed event ending at 00:00 ends the day before. Week and day views list events in columns with no hourly axis: the spec has no week or day design.

**Why.** The visible text must begin the accessible name, and axe flagged the label-based version. Reusing Tabs' look keeps the switcher consistent without nesting panels in the toolbar.

**Addendum (review).** Livewire UI Components doesn't require `ext-intl`: without it `CalendarModel` takes the week start from a CLDR region table (the one `@internationalized/date` falls back to) plus likely regions for bare languages, and names stay English. Impossible seconds or offsets skip the event in both stacks. A timed event ending at 00:00 is placed through the previous day, but its full date text names the actual end day. "+N more" moves focus to the day it opens in every stack. The Livewire calendar steps previous and next on the server (`goToPreviousPeriod`, `goToNextPeriod`), and `loadEventModal` carries the calendar's id so a default details child ignores other calendars.

## D-049: Markdown renders the same HTML in every stack

**Decision.**

- Livewire renders with `league/commonmark` (GFM, `html_input: escape`, `allow_unsafe_links: false`). React and Vue use `renderMarkdown` in `behavior/src/data/markdown.ts`, which tokenizes with `marked` and serializes commonmark's exact output; shared vectors check every case with `sanitize` on and off. Named character references outside a short table stay as written in React and Vue (same rendering, different bytes).
- Both stacks make the same four changes to commonmark's HTML: task items are `<li data-part="task"><label><input disabled type="checkbox"> text</label></li>`; table alignment is `data-align` (`start` · `center` · `end`); a link or image whose URL fails SafeUrl is dropped and its text kept; and `sanitize={false}` passes raw HTML through a tag-level allowlist (formatting, lists, tables, `details`, links and images, with `title`, `lang` and `dir` and SafeUrl-checked `href`/`src`). Other tags are escaped as text. There is no opt-in to unsafe HTML.
- The root is `.apui-markdown` with `data-mode` (D-002's one-root-class rule); `.apui-prose` carries the shared prose styles. `mode` `write` and `split` put Tabs over a Textarea; the edit event is `source-change` (Vue also `update:source`). Livewire renders every panel on the server and disables the hidden Textarea, and its `source` defaults to the `wire:model` value. EasyMDE and the Markdown image upload are removed; Livewire's default is now render-only.

**Why.** Prose that looks the same in every stack needs the same HTML. Escaping instead of sanitizing a DOM keeps the PHP and TypeScript paths identical and needs no DOMPurify.

**Addendum (review).** Both stacks cap block nesting at 100 (commonmark depth: a block quote is one level, a list two) and emphasis delimiter runs per inline container at 500; TS mirrors commonmark through a guarded marked Lexer/Tokenizer, byte for byte on the shared vectors at and past the limits. Raw-HTML `<img>` takes the same `data:` allowlist as Markdown images (PNG, GIF, JPEG, WebP). In Livewire, native control attributes go to the editor's Textarea, one named control posts from every tab, and a plain form (no `wire:model`) renders the draft in the browser with `renderMarkdown` through `apuiMarkdown`, the same HTML the server writes. That adds about 18 KB gzip to `alpine.global.js`. With `wire:model`, switching tabs flushes a debounced value before committing.

## D-050: Code, Clipboard and Kbd

**Decision.**

- **Clipboard** is `.apui-clipboard[data-variant]` (`button` · `icon` · `field`, default `button`) instead of the spec's `.apui-copy` and `.apui-copy-field`, per D-002. Parts: `button`, `field`, `value` and `tooltip` (a `role="status"` region, visible under the icon variant). It takes `value`, `timeout` (2000), `size` (`xs` · `sm` · `md`), `label`, `copiedLabel`, `copiedMessage` and `errorMessage`, and fires `copy` and `error`. Clipboard now ships in Livewire too.
- One copy helper (`createClipboard`, `writeClipboard` with an `execCommand` fallback) serves every stack and Code's copy button. Each copy resets to idle first, so a repeat is announced again; failures are announced, never silent.
- **Code** has no syntax highlighting. The `pre` is a focusable `role="region"` named by `label`, then the file name, then the language, then "Code", and stays LTR (D-004). `highlight` lines carry `data-highlight` on the `line` part; a hidden `status` part announces the copy. Props add `code`, `inline` and `copyable` (default true). Livewire's 2.x Ace editor is gone: editing is CodeEditor's job.
- **Kbd** renders `kbd.apui-kbd` keys; a shortcut is an outer `kbd.apui-kbd-combo` that keeps its order in RTL. Symbols are hidden from screen readers and followed by a translatable name. `platform` is `auto` · `mac` · `other`; `auto` renders the non-Apple keys on the server and swaps in ⌘, ⌥ and ⇧ after mount. Kbd now ships in React and Vue.

**Why.** A visible "Copied" plus a live region covers sighted and screen-reader users, and one helper keeps the timing identical. Code's spec has no token colors for syntax, and rendering the server's keys first avoids a hydration mismatch.

**Addendum (review).** Clipboard's success event is `copied` (React `onCopied`), apart from the native `copy` event a manual copy fires. React keeps `onCopy` and Vue still emits `copy` as deprecated aliases; neither can catch native copies. Livewire dispatches only `copied`. A new value clears a stale "Copied", even from a copy still in flight. After a failed copy, the button and icon variants show the `field` and `value` parts beside the button with the value selected, so it can be copied by hand. Code copies the exact source (a final newline and `\r` included), and its line parts are separated by newlines so the `pre` text reads line by line, with a column flexbox so they add no blank lines.

## D-051: Icon and the directional icon list

**Decision.**

- Icon is `span.apui-icon` around the registry's `svg` (D-017) or the author's own `<svg>`. `variant` is `plain` or `tile`; a tile is the root with `.apui-icon-tile`. Sizes are `sm` 14, `md` 16, `lg` 20 and `xl` 24px; tiles are 32, 40, 48 and 56px. `color` sets a plain icon's text tone or a tile's soft fill; the tile gets the high-contrast soft edge (D-035).
- `label` makes the icon `role="img"` with `aria-label`; without it the icon is `aria-hidden`. Livewire's 2.x `label` was visible text beside the icon; it's now the accessible name.
- Directional icons are a list in the registry (`DIRECTIONAL_ICONS` in `behavior`, `IconRegistry::DIRECTIONAL` in Livewire): `arrow-left`, `arrow-right`, `chevron-left` and `chevron-right`. Apps extend it with `registerDirectionalIcons` or `IconRegistry::registerDirectional`, every component's `data-mirror` follows it, and `mirror` overrides it per icon.

**Why.** One list decides mirroring for every component in every stack, so a chevron can't flip in one stack and not another.

**Addendum (review).** A caller's `aria-label` or `aria-labelledby` names an Icon as `label` does (`role="img"`, not hidden); `label` wins. Livewire passes `classes.svg` to blade-icons fallbacks too.

## D-052: Swap is a token-driven primitive in every stack

**Decision.** Swap has no design spec and ships in all three stacks as a minimal primitive, as D-032 did for Grid and Stack. `label.apui-swap` wraps a native checkbox (`control`) over `on` and `off` parts, and CSS swaps them on `:checked`, so `wire:model` needs no script. Checked state follows D-018 (`wire:model`, `v-model:checked`, `checked` with `onCheckedChange`). `label` is the required accessible name; `onIcon` (default `sun`), `offIcon` (`moon`), `transition` (`fade` · `rotate` · `none`, none under reduced motion), `size` (`sm` · `md` · `lg`, the control heights) and `disabled` complete it. Livewire's `true`/`false` slots and `true-icon`/`false-icon` remain as aliases.

**Why.** Swap was Livewire-only and DaisyUI-based; a native checkbox gives it keyboard and screen-reader support for free.

## D-053: Carousel runs on the D-041 carousel widget

**Decision.**

- Carousel reuses `carouselDefinition` rescoped to `carousel`. Spec parts map to Zag's: track is `itemGroup`, slide `item`, nav `prevTrigger` and `nextTrigger`, dots `indicatorGroup` and `indicator`, plus `autoplayTrigger`; `header` and `title` stay.
- `perView` becomes the machine's `slidesPerPage` plus a 0.15 peek above one, with `slidesPerMove: 1` and 12px spacing. Positions are count − perView + 1, rendered the same by the server and every stack; dots hide with one position.
- With a `title`, the header holds the heading (`headingLevel`, default 3) and the buttons; without one, the buttons overlay the viewport. Slides default to a Card built from `image`, `alt`, `title`, `description` and `href`; a scoped `slide` slot (Livewire `@scope('slide', $slide)`, Vue `#slide`, React `renderSlide`) replaces it.
- `interval` defaults to 5000ms and Carousel wraps only with `loop`. Autoplay starts paused under reduced motion; the shared adapters do this, so ImageSlider does too.
- `carouselMachine` seeds Zag's pre-measure snap points with `carouselPageCount`, so server-rendered dots and the next button agree with the mounted carousel.

**Why.** D-041 built the widget for exactly this reuse, and one machine keeps the slider and the carousel's keyboard and announcements identical.

**Addendum (review).** The autoplay button is the root's first child, first in the Tab order, and sits over the viewport through its grid row. A caller's `aria-label` is kept. When every slide has a distinct `id`, it keys the slides in every stack, else their index. Livewire's root `wire:key` carries the slide count and a hash of the options, so a morph that changes them remounts the carousel.

## D-054: Theme choice lives in `behavior` and applies before first paint

**Decision.**

- `behavior/src/theme.ts` owns the choice: `light` · `dark` · `high-contrast` · `system` (default). A choice sets `data-theme` on `<html>`, persists under localStorage `apui-theme` (guarded), and is broadcast to other toggles and tabs. `system` follows `prefers-color-scheme` live; it doesn't map `prefers-contrast`.
- The blocking head snippet is `themeScript()`, shipped byte for byte as Livewire's `@apuiThemeScript` (with the Vite CSP nonce) and React and Vue `<ThemeScript>`. Toggles apply a theme on a pick and, for `system`, on an OS change. On mount they leave it to the head script, except a Livewire toggle bound with `wire:model` (the server's value, such as a profile setting), which applies and stores that value once when it differs from the stored choice. A plain `value` never changes the page, so docs pages can show toggles with fixed values; a React or Vue parent that controls the value calls `applyTheme` itself.
- ThemeToggle variants: `segmented` (default) is `.apui-theme-toggle.apui-tabs` with a `role="radiogroup"`; `menu` composes DropdownMenu with radio items, "Match system" last; `icon` switches light and dark (high contrast goes to dark). Segmented and menu offer all four choices; `choices` narrows them.
- The 2.x `mary-theme` storage keys, the `<html>` class, the `theme-changed` events and the `mary-toggle-theme` window event are removed; the change event is `value-change`. React's `modes` becomes `choices`.
- Where an inline script can't run, as with React's client-rendered `<ThemeScript>`, the stack applies the stored choice once on mount, and only while `<html>` has no `data-theme`, so it never overrides the head script; SPAs that want no flash inline `themeScript()` in `index.html`. A Livewire toggle bound with `wire:model` also applies a value the server sets later. Under a 2.x `ThemeProvider` (React) or `provideTheme` (Vue) the toggle still drives the provider; high contrast reaches it as `light`.

**Why.** A theme applied after paint flashes. One script and one storage key keep every stack, tab and toggle in agreement.

**Addendum (review).**
- *Controlled toggles.* A toggle whose value its parent owns (React `value`, Vue `modelValue`, Livewire `wire:model`) only reports a pick. It applies, stores and passes a choice to a 2.x provider when the bound value changes to it after mount, so a parent that rejects a pick leaves the page alone. This replaces "a React or Vue parent that controls the value calls `applyTheme` itself". The value a toggle mounts with is still never applied in React or Vue, and neither is a plain Livewire `value`; `wire:model` keeps its apply-once-on-mount-when-different.
- *Default handoff.* The head snippet records the choice behind `data-theme` as `data-theme-choice` on `<html>`, and `applyTheme` keeps it current. An uncontrolled toggle with nothing stored (and no 2.x provider) starts on that recorded choice, else its own default, which it applies only while `<html>` has no `data-theme`.
- *Other tabs.* Only toggles that read storage (uncontrolled and persisting) follow a choice another tab stores, and the page follows through them. Controlled, bound and `persist: false` toggles ignore storage events.

## D-055: ThemePreview is a Blade card picker

**Decision.** ThemePreview stays Livewire-only (D-003) but is now a Blade component, `<x-artisanpack-theme-preview>`: `.apui-theme-card` native radios (with `wire:model` on each input, so it needs no Alpine) whose miniatures carry `data-theme` and `data-preset` and render with the real tokens; a System card shows light and dark halves. It takes `options` (`{value, label, theme?, preset?}`) and `value`. The 2.x `<livewire:theme-preview>` theme builder and its `/artisanpack/theme-preview` route are removed. This replaces D-003's description of ThemePreview as a theming dev tool. Where a theme builder lives in 3.x (artisanpackui.dev, the docs site's builder in #30, or the package) is open in ArtisanPack-UI/livewire-ui-components#142.

**Why.** The spec defines ThemePreview as selectable cards. Miniatures drawn from tokens stay correct after a rebrand, where screenshots would go stale.

## D-056: Upgrade rules are generated, and every stack applies the same ones

**Decision.**

- `@artisanpack-ui/codemods` (`packages/codemods`) holds the migration tooling: the upgrade rules, the React and Vue codemods (`npx @artisanpack-ui/codemods react|vue`) and the generator for the upgrade guides in `docs/upgrade/`.
- **The rules are a diff, not a hand-written list.** "Before" is the Phase 0 catalogue of each stack's 2.x API (`contributing/inventory/data/api-<stack>.json`), "after" is the manifest. `component-map.json` and `api-aliases.json` pair the names; `rules/curated.json` adds what names can't say (a value to write, an attribute to add, a note). The build rejects a rule whose target prop or value the manifest doesn't have, and turns a 2.x member with no rule and no place in the manifest into a `manual` rule.
- **One rule set, three appliers.** `generated/upgrade-rules.json` covers all stacks. The Livewire half ships as `generated/upgrade-rules.php`, which Livewire UI Components copies with its asset build; `php artisan artisanpack:upgrade-ui` lives there (#67) and applies the rules with a PHP twin of `planAttribute()`. The guides' tables are generated from the same file.
- **Automatic only when the tool can decide.** Rule kinds are `rename`, `value`, `split`, `invert`, `part-class`, `remove`, `manual`, and for Blade `wrap` (tooltip attributes become a wrapping Tooltip, D-029) and `content` (`label` becomes the default slot). A removed flag is deleted; a removed attribute that carried a value is left and reported. Button `variant` is a `split`: a literal color moves to `color`, a literal variant stays, anything dynamic is reported. Renamed events are rewritten and marked for review, because their payloads changed.
- **Raw DaisyUI classes are reported, never rewritten**, with file, line and column, from the Phase 0 scanner's lists. `bg-primary` and the other semantic utilities aren't reported: the Tailwind preset keeps them (D-011).
- **Tags the rules don't name are left alone**, so `<x-artisanpack-ec-*>` and other package-owned tags are safe. React and Vue only touch what a file imports from the package; Vue's `--global` opts unimported tags in.
- **The codemods edit by offset** (TypeScript's parser and `@vue/compiler-sfc`, written through `magic-string`), not by reprinting an AST, so formatting and comments survive. They are jscodeshift-style in use, without the jscodeshift dependency, which can't parse Vue templates.
- Vue binds the manifest's `value` as `modelValue`, so a Vue rule that targets `value` writes `modelValue`.
- Child components the manifests don't describe (`menu-item`, `tab`, `step`, `timeline-item`) keep their names; their rules aren't checked against the parent's manifest. Livewire UI Components checks every Livewire rule against its registered tags and constructor arguments instead.

**Why.** The Phase 0 scan found about 530 usages a codemod can rewrite and 4,000 class and theme references it can't. Generating the rules from the manifest keeps the tools, the guides and the components in agreement, and the manifest check stops a rule from writing an API that doesn't exist. Reporting what can't be decided is safer than a rewrite that looks right and isn't.

## D-057: Drag and drop runs on one engine in `behavior`, controlled in React and Vue

**Decision.**

- **One engine, in `@artisanpack-ui/behavior`.** The framework-neutral engine from `@artisanpack-ui/livewire-drag-and-drop` 2.1 (pointer, touch and keyboard input, the drag session, announcements, auto-scroll) moves to `behavior` as `widgets/drag-and-drop`, with React and Vue adapters. `livewire-drag-and-drop` is to become the Alpine adapter on top of it, its `x-drag-context` and `x-drag-item` directives registering elements with the engine (livewire-drag-and-drop#23, once `behavior` 1.1 is published); until then it keeps its own copy. Per-stack libraries (dnd-kit, vue-draggable) are ruled out because keyboard moves and announcements would differ from Livewire's.
- **Elements are found by attribute, state is kept off the element.** Contexts are `[data-drag-context]` (or `x-drag-context`), items `[data-drag-item]` (or `x-drag-item`). `registerDragContext(el, options)` and `registerDragItem(el, id)` keep options and ids in weak maps. The defaults, the `drag:*` events and their details, the `data-drag-*` attributes and the `ldd-instructions-*` ids stay as Livewire Drag and Drop 2.1 has them, so the Alpine path doesn't change.
- **Controlled mode for frameworks that own their DOM.** With `controlled: true` (what the React and Vue adapters set) the engine never moves a node. A keyboard move changes the session's position, not the DOM; the drop indicator is an overlay fixed over the page instead of an element among the items; `drag:drop`, `drag:end` and `drag:revert` carry `toContext`, `toIndex` and the resulting `fromOrderedIds` and `toOrderedIds`; cancelling restores nothing because nothing moved. After a keyboard drop the engine refocuses the item by id once the framework has rendered it. A drag is controlled when its context, or any context in its group, is. `applyDragMove(lists, detail)` turns a detail into new arrays. Apps apply moves on `drag:end`, which only fires once a drop is committed.
- **Adapters.** React: `useDragContext(options)` and `useDragItem(id)` return spreadable props with a ref; `useDragItems()` returns `item(id)` for lists rendered with `map()`. Vue: `v-drag-context` and `v-drag-item` directives (which work in `v-for` and render on the server through `getSSRProps`) and `useDragContext(target, options)`. Both render the same attributes as the Alpine directives.
- **Right to left (livewire-drag-and-drop#22).** The arrow keys follow what's on screen: RTL swaps the left and right arrows' meaning, so ArrowRight moves to the container or item on the right, and a vertical `column-reverse` list swaps up and down (Home and End stay the logical first and last). Horizontal hit-testing follows the list's flow (RTL or `row-reverse`). The horizontal indicator uses `border-inline-start` (the overlay sits on the inline-start edge), and its color is `--drag-indicator-color`, else `--apui-color-primary`.

- **Roles and announcements (1.1 review).** An item that isn't in a list gets `role="button"`; a list item (`<li>`, or a child of `ul`, `ol`, `role="list"` or `role="listbox"`) keeps its native role, so the list keeps its items. Registering adds `tabindex="0"` and the instructions' `aria-describedby`, and undoing it removes only what it added. An item with links or buttons inside should give the drag its own handle. Announcements go to the page's Announcer (D-073); the engine's own live region, created empty when the first context or item registers, is the fallback.
- **Keyboard is not the single-pointer alternative.** The keyboard mode doesn't satisfy WCAG 2.5.7 (Dragging Movements) for pointer users. A consumer that drags (a kanban board, a sortable list) must also offer a click path, such as a "Move to…" menu. DashboardGrid does this itself: clicking the grip picks a widget up, a click on the grid puts it there, and a size chip button steps its size.

**Why.** The ecommerce React and Vue ports need drag-and-drop for kanban cards and columns, product variants and media, and the promotion rule builder (#140). One engine keeps pointer, keyboard and screen-reader behavior identical across the three stacks, and putting it in `behavior` follows the Alpine/React/Vue adapter pattern the design system's other widgets use (D-015). React and Vue re-render lists themselves and break when nodes move behind their back, so they need the engine to report moves rather than make them.

## D-058: Markdown's toolbar runs on one engine in `behavior`, and its shortcuts belong to the instance

**Decision.**

- **One engine (#157).** `behavior`'s `form/markdown-toolbar` holds the commands, the text edits they make, shortcut parsing and matching, the toolbar's keyboard handling and split mode's scroll sync. Livewire drives it through the `apuiMarkdown` Alpine component; React and Vue call the same functions. Edits go through the browser's `insertText`, so they join the undo history and fire `input` like typing, which every stack's binding already listens to.
- **Commands.** heading2, heading3, bold, italic, bulletList, orderedList, taskList, quote, code and link, with RichTextEditor's names where they overlap. Line commands change every line the selection touches, replace another heading or list prefix, and come off when every line has theirs. Bold, italic and code wrap or unwrap; code across lines is a fenced block. Link selects a translatable placeholder URL to type over.
- **Shortcuts are per instance.** `shortcuts` remaps any command, or `focusToolbar`, or turns it off with `false`. They are spelled like Spotlight's (`mod+k`). Every modifier must match exactly, a shortcut matches by physical key when Alt or Shift changes the character, and AltGr never matches. The defaults follow GitHub and Google Docs and skip keys browsers or operating systems keep: ⌘⇧3 to ⌘⇧5, ⌘⇧C, ⌘H and Ctrl+Alt+T.
- **The editor wins inside its text.** While the source or the toolbar has focus, a handled shortcut stops there, so `mod+k` inserts a link instead of opening Spotlight. An app that wants ⌘K global sets `link` to `false` or another key.
- **Focusing the toolbar needs no function key.** The default is Alt+Shift+T, not Alt+F10, because iPad keyboards have no function keys. Escape returns to the text.
- **Touch.** A scoped `toolbar` slot gets the built toolbar and places it, so a consumer can dock it above the on-screen keyboard. Buttons cancel `pointerdown`, so a tap doesn't move focus or close the keyboard.
- **Split mode.** The source sets the row's height, and the preview fills it and scrolls, so the two can scroll together. They are synced by proportion, both ways, with the echo suppressed.

**Why.** Every product that takes Markdown (notes, CMS fields, issue descriptions, comments) needs the same toolbar, and a shared engine keeps the edits and keys identical across stacks. Apps already bind page-wide keys, so the editor can't assume any key is free; making each shortcut the instance's to change is the only safe default.

## D-059: SaveStatus announces what changed, not every save

**Decision.**

- **One component for every autosaving surface (#156).** SaveStatus shows `idle`, `saving`, `saved` (with how long ago, through `Intl.RelativeTimeFormat`: minutes, hours under a day, then calendar days, weeks, months and years, kept current every 30 seconds), `offline` (with the number of changes waiting, in the locale's plural form through `Intl.PluralRules`), `error` and `conflict`. Each state has its own icon and text, so color never carries it alone: offline is the warning color, error and conflict the error color, and saved tints only its check. `message` replaces the text of the last four, such as why a save failed.
- **The visible text isn't the live region.** What changed is said separately, so the clock ticking over and "Saving…" flickering on every keystroke are never read out. It goes to the page's Announcer (D-073) as a bubbling `announce` event; the component's own visually hidden `role=status` part (the announcer part) is the fallback, filled only when no Announcer heard the event. The throttle, dedupe and not-on-first-render rules below apply either way.
- **What's announced.** `idle` and `saving` never are, and `idle` forgets what was said. Other states are announced when their message differs from the last one announced, so "Saved" is said once while someone types, and again once an error, offline or conflict announcement has gone out. Messages leave out the time and the queued count. Announcements are at least `throttle` apart (2000ms by default); a newer one replaces one still waiting, and a return to `saving` drops it. The region empties after 5 seconds. The state a component renders with isn't announced: it's already on the page.
- **One engine.** `behavior`'s `widgets/save-status` holds the states, text, icons and the announcer. Livewire renders the state on the root (`data-state`, `data-saved-at`, `data-queued`, `data-message`) and `apuiSaveStatus` reads it back, so a re-render after a save drives the announcements; `set()` writes the same attributes from script, for `saving` while a request runs (Livewire renders once per request) and for an offline queue Livewire can't reach. React and Vue use `useSaveStatus`, which shows the relative time only after mount, so a server render in another locale or a minute earlier hydrates without a mismatch.
- **Polite, even for errors.** Error and conflict use the same polite region: an autosave failing mustn't cut off what a screen reader is saying while someone types. A blocking failure that needs action now belongs in an Alert.

**Why.** Every autosaving editor (notes, dashboards, RichTextEditor, CodeEditor, Markdown, long forms) needs this indicator, and without a shared one each invents its own words and either stays silent or announces every save. Announcing changes of meaning, throttled, is the least a screen reader user needs to trust that their work is safe without being interrupted.

## D-060: Outline reads headings in the browser and marks the section being read

**Decision.**

- **Two sources (#155).** Outline takes `items` (`{ id, label, level }`), which the server renders, or a `target` container whose `h1` to `h6` it reads in the browser, between `minLevel` (2) and `maxLevel` (3). The browser is the only place every stack sees the same headings: Livewire's Markdown renders through commonmark, React's and Vue's through `renderMarkdown`, and an app's own article HTML through neither. A target list is built again when the container's content changes, so it follows a Markdown preview as it's edited.
- **Headings get ids, the renderer doesn't change.** A heading without an id gets one from its text (`outlineSlug`: letters and digits in any script, Latin, Greek and Cyrillic accents dropped, made unique in the document); ids already there are kept, and a repeated one is listed once. Because the text is written by people, `idPrefix` (such as `user-content-`) keeps those ids apart from the app's own and from globals like `window.config`; use it for user content. Markdown's output stays byte for byte what commonmark writes, so the shared vectors and the PHP renderer don't change. `data-outline-ignore` and `data-outline-label` let an author drop or rename an entry.
- **Nested lists.** Entries nest by level in `ul`s; a skipped level nests under the nearest shallower heading. Links hang from one rail and nested levels indent the link, not the rail, so the indicator always lands in the same place.
- **The current section.** It's the last rendered heading at or above the reading line (`offset` px below the top of whatever scrolls the headings: the window or a pane such as Markdown's split preview, or the heading's own `scroll-margin-top` when that's larger), or the last heading in view once the end is reached, so a short final section can still be current. It's `aria-current="location"`, shown by an indicator, weight and color together. It's not announced: a reader who wants it moves through the links.
- **Jumps.** A plain click on a link to a heading (only `h1` to `h6` or `role=heading`, so an id from data can't steer focus elsewhere) scrolls to it, smoothly, or instantly under `prefers-reduced-motion`, then pushes the id onto the history (Back returns) and moves focus to the heading (`tabindex="-1"` if needed), so keyboard and screen reader users continue from the section. The clicked section stays current until the jump's scrolling settles and the reader scrolls again. Modified clicks keep the browser's meaning.
- **Layouts.** `panel` for a sidebar; `collapsible` for narrow widths: the title becomes a disclosure button (`open`, `open-change`) and a jump closes it. Choosing between them by breakpoint is the page's job, as with Navbar and Drawer.
- **One engine.** `behavior`'s `widgets/outline` holds the rules; `apuiOutline` drives the server-rendered list or builds one from `target`, and React and Vue use `useOutline`. Server-rendered links bind `isCurrent($el)`, never an id written into an Alpine expression, since ids can come from content.

**Why.** Long notes, help pages, CMS articles and the docs site all need the same outline, and its two hard parts (which section is current, and a jump that respects reduced motion and focus) are easy to get subtly wrong per app. Reading headings in the browser serves Markdown in every stack without changing what its renderers write.

## D-061: FilterChip owns a Popover panel and grows to 44px in comfortable density

**Decision.**

- **The chip owns its panel (#154).** FilterChip runs on Popover's machine: its trigger is the popover's trigger (`aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`) and its default slot is a Popover panel, labelled by the chip's label. The control that sets the filter goes inside: CheckboxGroup for several values, RadioGroup for one, Combobox for a long list, a DatePicker for a range. A chip doesn't drive a Select or a Combobox's own listbox: those are fields with their own triggers and labels, and a second trigger for them would mean two controls for one value.
- **Its own scope on the trigger.** The trigger and the chip's other parts carry `data-scope="filter-chip"`, so Popover's trigger styles don't apply; the panel keeps Popover's scope and stylesheet.
- **The value is text the chip is given.** `value` is a list (or one string) of what to show. The first `maxValues` (2) are spelled out after the label and its separator ("Label: Bug, Docs"; the separator is its own part, so the panel the label names is just "Label") and the rest counted: "+2" for the eye (`aria-hidden`), "and 2 more" for the ear, so the trigger's name reads naturally. The chip is active whenever there's a value; `active` overrides that both ways. Every string (separator, join, more, clear) is in `labels`.
- **Clear is a sibling, not a child.** An active, `clearable` chip shows a clear button in the pill's end cap, beside the trigger (a button can't hold a button), named "Clear {label} filter". It dispatches a bubbling `clear` with the chip's label as detail (Livewire binds it with `wire:clear` or `x-on:clear`) or calls `onClear` (React, Vue); the page empties the filter, and focus moves to the trigger, since the button that had it goes. The chevron stays in the trigger either way, so the chip always shows it opens something.
- **Sizes and density.** md is 36px (`--apui-control-height-md`, the height of a search Input beside it) and sm 28px. Comfortable density grows either to at least 44px, a literal rather than `--apui-control-height-lg` (which presets such as Ledger shrink to 38px), read from the inherited `--apui-density` so a compact region inside a comfortable one stays compact. This is the one place density changes a control's size, because filter bars are where touch layouts need it and the issue asks for it; density still never shrinks a control.
- **Glass.** Inside any `data-surface="glass…"` container a resting chip takes the opaque `--apui-surface-default` fill, so its text and edge hold 4.5:1 and 3:1 over any picture; measured on today's glass, `--apui-border-default` alone drops to 2.2:1 over a white or black backdrop. An active chip's soft fill is already opaque.

**Why.** Issue boards, the admin-scale Table and saved views in the commerce admin all need the same compact filter control, and the Badge guidance already pointed people to a filter chip that didn't exist. Owning a Popover keeps the trigger, panel, focus and Escape behavior identical in every stack, and a chip that takes its value as text works with any control in the panel.

**Extended by [D-088](#d-088-navigation-item-heights-follow-density-the-collapsed-sidebar-width-is-a-token):** navigation items are the second named exception to "density never changes control sizes", with the same literal 44px in comfortable density.

## D-062: External manifests let satellite packages run the gates on their own components

**Decision.**

- **An `external` flag (#144).** A manifest marked `"external": true`, or every manifest when the caller passes `{ external: true }` (the gates config's `external`, the CLI's `--external`, the parity helpers' `external`), describes a component outside the design system. It may use its own root class and token prefix (`ec-price`, `--ec-price-gap`) instead of `apui-` (D-002), ship in any non-empty set of stacks instead of all three (D-003), and name boolean props its own way. Everything that keeps the stacks in parity still applies: the schema, standard part names, enum values and defaults, the a11y and fixture checks.
- **The design system's own manifests are never external.** A test holds `packages/manifest/components/` to that, so the flag can't become a way around D-002 or D-003 here.
- **The satellite supplies its Blade tag.** `BladeFixtureHost` takes a `prefix` (`x-ecommerce-storefront::`) or a tag per component, and `ManifestParity::forBlade` a `tag`; the manifest's Livewire `name` stays the bare name, as for design-system components.
- **Callbacks are a prop type.** `function` joins the prop types for props such as Table's `rowLabel` (#141). The parity effect check skips them, since what a callback changes depends on other props.

**Why.** The ecommerce storefront, admin and kanban ports need the same cross-stack visual, axe and parity gates for their own components, which aren't design-system components and won't all exist in every stack at once. Relaxing only the naming and stack rules, per manifest or per run, gives them the gates without weakening them for the design system.

## D-063: DashboardGrid stores one layout and works out narrower grids

**Decision.**

- **One stored layout (#153).** The consumer stores `{ id, x, y, w, h, size }` per widget for the widest grid only (`columns`, 12), with `x` from the inline start. The grid's column count comes from its own width through a container query (`--apui-dashboard-columns`, `-md` under 64rem, `-sm` under 36rem, the last two never more than the first), never from the viewport.
- **Narrower grids flow in reading order.** Under 64rem the grid flows, even when `-md` has as many columns as the widest; the CSS says so with `--apui-_flow: 1` and the controller follows it. A narrower grid places the widgets by row, then column, each as wide as the grid allows, with CSS Grid's sparse auto-placement. The CSS alone does this for a server render (`span min(w, columns)` in row flow), and the controller's projection is the same algorithm, so nothing moves when the script starts. Widgets render in reading order in every stack, so the tab order follows the screen.
- **Pack-back keeps what didn't move.** A move in a narrow grid changes the order. The widgets before the first changed place keep their wide cells; the rest are placed after them in the new order, so the wide layout's reading order is exactly the new one. A wide layout is never rearranged wholesale by a phone edit.
- **Collisions only push down.** In the widest grid the moved or resized widget stays where it lands and whatever it overlaps moves below it, in a chain. Nothing floats up to fill a gap. Previews are always worked out from the layout at pick-up plus the target, so widgets a drag passes over aren't left pushed down.
- **Named sizes.** Widgets snap to sizes the consumer defines (default S 3×2, M 4×4, L 6×4, XL 12×4); each widget lists the ones it supports. Shift and the arrows step through them; the resize handle snaps to the nearest.
- **Keyboard first, one announcer.** The grip is a button: Space or Enter picks up and drops, the arrows move a cell (a place in a narrow grid), Shift and the arrows resize, Escape cancels, Delete removes. Announcements go through the drag-and-drop engine's polite live region (D-057), the shared announcer #108 asks for, so every move in the design system sounds alike.
- **Controlled.** `layout` in, `layout-change` out, only on a drop, a resize or a removal; saving is the consumer's job. A change the consumer doesn't take is undone on the next render.
- **Two components.** DashboardGrid is the grid; DashboardWidget is the frame (header, body, footer, a state part for loading, empty and error, and the edit tools). The edit tools render only in edit mode, and the body is inert while editing.

**Why.** Store admins, CMS dashboards, analytics and the Personal Dashboard App all let users arrange an overview, and each would otherwise build its own grid with its own drag, keyboard and screen-reader bugs. Storing one layout keeps saving simple and avoids per-breakpoint layouts drifting apart; flowing narrower grids in reading order keeps them usable and accessible without extra data.

## D-064: Chart grows the analytics layers without changing the charts it already draws

**Decision.**

- **Additive geometry (#164 to #166, #168).** `chartGeometry` gains a comparison series, annotations, data gaps, a still-processing tail, unusual days with their usual range, horizontal bars and the heatmap. Each adds fields to the geometry only when it is used, so a chart without them is byte-for-byte what it was, and Livewire's `ChartGeometry` port and the shared vectors keep passing until the port takes the additions on.
- **Comparison (G1).** A series marked `{ comparison: true }` is the previous period: dashed in `--apui-chart-comparison`, no area (a dashed outline on bars and in a horizontal bar's track), hollow dots, a dashed legend key. It lines up with the other series by index, which is the day offset, not by date. Its own `labels` name its dates, and the tooltip then reads as rows (`data-tooltip-rows`): each series, the comparison and a Change row (a signed percentage with one decimal, New when the previous value is 0, the missing mark when either is missing). The table gains Previous and Change columns. Only the first comparison series counts, and the donut and heatmap ignore it.
- **Annotations (G2).** Markers sit in a row above the plot, numbered in date order, with a dashed line to the axis. A range shades the plot. Each marker has a 24-unit target around its 18-unit shape, and markers closer than 24 viewBox units cluster into one badge with their count, so targets never overlap; unusual-day diamonds that would land closer are moved apart, and back inside the plot when that pushes them past its end. The plot of a chart with markers never draws a viewBox unit under one CSS px (stacks set `--apui-_plot-width` to the geometry's width, and a narrower card scrolls the plot), so the targets are 24 CSS px, not only 24 units (SC 2.5.8). Each marker is a focusable button that shows its title on hover and focus and dispatches a bubbling `annotation-select` with its ids. The details, edit and delete Popover and the add-annotation form belong to the app, built from Popover, DatePicker, Select and Input, because annotations are the app's data (per site, automatic or not). The table gains an Annotations column with the numbers.
- **Gaps and processing.** A gap breaks the line, draws no zero and hatches from the last point before to the first after. Processing data draws as a dotted tail over a hatched band. Both fill from a hatch pattern whose id each stack makes unique per chart.
- **Unusual days (G78).** A warning diamond with "!" sits in the marker row, with a ring on each point, over the shaded usual range (`expected`). It is a shape and a glyph, never color alone, and a focusable button named by the value and the usual range (for a run of days, the value furthest outside its usual range, or the largest without one); `anomaly-select` opens the app's panel under the chart. Detection is the app's.
- **Horizontal bars (G3).** `orientation="horizontal"` draws HTML rows, not SVG: the category at the inline start, the bar growing from it and its value at the end. Ranked bars aren't a time axis, so they mirror in RTL. This is an exception to the plot rule in D-004, and time axes still never mirror. `limit` sums what is past it into an Other row (grey, last, never a filter); `other` marks a bucket the app grouped itself.
- **Heatmap (G5).** `type="heatmap"` draws a row per series and a column per label, each cell one of five equal steps of `--apui-chart-sequential-1…5` between the smallest and largest value, with a Fewer to More scale. 168 cells would be 168 tab stops, so only one cell is in the tab order; the arrow keys, Home and End move it, and the table view lists every value.
- **Strings.** Chart's `labels` already holds the categories, so its translatable strings are `strings` (`CHART_STRINGS`). Components older than 1.1 keep `labels` for strings; components new in 1.1 take `strings` too (D-092).
- **Tokens (G7).** `--apui-chart-comparison`, `--apui-chart-other`, `--apui-chart-hatch`, `--apui-chart-sequential-1…5` and `--apui-chart-diverging-1…5`, in light, dark and high contrast. The first three and the strong end of each ramp are contrast pairs at 3:1 on every surface. In dark, the sequential ramp runs from the surface up, so the most is always the most contrast.

**Why.** Analytics 2.0 builds its reports only from design-system components, and forms and ecommerce-analytics will reuse them. Keeping the additions out of charts that don't use them lets the stacks take them on one at a time without a flag day for the PHP port.

## D-065: FunnelChart is HTML, mirrors in RTL, and its drop-off is a button

**Decision.**

- **One component, two layouts (#167).** `FunnelChart` draws `rows` (G48, the default) or `bars` (G4) from `funnelGeometry` in `behavior/data`. Rows are a real table: a row per step with its number, name and description, a track (who continued, solid, then who dropped off after the step, hatched, against step 1), and aligned count, from-previous, from-start, dropped and time columns. Under 36rem the rows stack, and each number keeps its column name. Bars are for compact places with up to four steps: each bar against step 1, with a hatched cap for those lost since the step before, and a table view.
- **Small multiples (G51).** `groups` draw the same rows side by side for each value of one dimension, each against its own step 1, lined up by step. Each header is a button that fires `group-select`, for click to filter.
- **The drop-off is a button.** It is a full-height segment at least 24px tall, named by how many dropped off after which step, and it fires `drop-off-select`. The app shows where those people went. A step's `coverage` marker is a small Badge button beside its count that fires `coverage-select`. Durations are the app's formatted `time`.
- **HTML, not SVG.** Steps run from the inline start and bars grow from it, so the funnel mirrors in RTL like horizontal bars (D-064). The hatching is a CSS pattern with an edge, so it reads on any surface and survives forced colors.

**Why.** The analytics funnel report needs long step names, five numbers per step, a mobile layout and a reachable drop-off, which stepped bars can't give past four steps. Sharing the colors, hatching and table view keeps the compact bars and the report the same chart.

## D-066: A prop or part can carry the props it needs in the gates

**Decision.**

- A manifest part can name the props that make it render (`"fixture": { "type": "heatmap" }`). The parity checks render it with the fixture's `parts` props plus those whenever the shared parts render doesn't include it.
- A manifest prop can name the props it only takes effect with (`"fixture": { "orientation": "horizontal" }`). The effect check compares a render with those props against one with the prop added.
- `validateManifest` rejects names in either fixture that aren't props. The TypeScript and PHP parity checks behave the same.

**Why.** Chart's heatmap and horizontal rows can't render in the same chart as a line plot, and `limit` has no effect on vertical bars. Exempting those parts and props would leave them unchecked; naming the props they need keeps every part and prop in the gates (D-016).


## D-067: One number formatter for every report widget

**Decision.**

- **`formatNumber` in `behavior/data` (#172, G11).** One pure function formats a value as a `count`, `percent`, `points`, `duration` or `currency`, through `Intl.NumberFormat` in the given `locale`, so German reads `1,2 Mio.` and `41,3 %` without per-app rules. Livewire UI Components ports it to PHP (`NumberFormatter`, ICU) with the same names and the shared vectors in `behavior/test/fixtures/number-vectors.json`.
- **Compact where space is tight.** `notation: 'auto'` (the default) is compact from 100,000 up and full below; `compact` and `standard` force one or the other. Compact keeps at most one decimal (`1.2M`, `18.2K`).
- **A percentage is a ratio.** `0.413` is `41.3%`, as `Intl` and ICU read it. The default is one decimal under 10% and none from 10% up (the table rule); KPIs pass `digits: 1`. A positive value that rounds to zero is `<0.1%`, never `0%`. A rate's change is `points` (`2.6 pp`), never `%`.
- **Durations are in seconds.** `41s`, `2m 41s`, `1h 04m`, each unit from `Intl`'s narrow unit style.
- **Never Infinity or NaN.** A missing or non-finite value is the missing mark (`—`).
- **Deltas (`formatDelta`).** It returns `{ text, trend, sentiment, state }`: the change without a sign (the arrow carries it), `New` for a percent change from 0 to a nonzero value (0 to 0 is flat; a `points` change from 0 is a value), `—` when either is missing, and `flat` with `0%` when the change rounds to zero (under 0.05%). `kind: 'points'` takes the difference of two ratios. Sentiment comes from `goodWhen`: `up` (the default), `down`, so bounce rate falling is positive (G12), or `neither`, for counts such as countries that are neither good nor bad.
- **Small samples (`formatShare`, G40).** From a base of 100 a share is a percentage. Under 100 it is written as a count (`1 of 2`) and `hideChange` is set; under 10 `countsOnly` is set too, so the app shows counts for rates and drops the trend chart. Every widget uses the same thresholds.
- **Strings.** `New`, `—`, `{value} pp`, `<{value}` and `{part} of {base}` are translatable through `strings` (`NUMBER_STRINGS`).
- **The report charts take a `locale` too.** Chart, FunnelChart and GeoMap have an optional `locale` (Laravel's `pt_BR` is normalized with `normalizeLocale`). Set, their values, axis ticks, shares and changes go through `Intl.NumberFormat` in it, compact as `formatNumber`'s counts (up to one decimal, in the locale's own units) and percentages with one decimal, so a German funnel reads `40,0 %` beside KPIs reading `40,0 %`. A change keeps its explicit sign. Unset, they print the built-in English form they always have (`1,234.5`, `$4.1k`, `40.0%`), so existing charts and the shared vectors don't change; the `de`, `ar` and `pt_BR` vectors in `chart-vectors.json` cover the locale path. GeoMap's `locale` already named its countries, so it now formats its values too.

**Why.** Analytics, forms and ecommerce-analytics each print the same kinds of numbers in tables, tooltips and KPIs. One formatter with one set of rounding, compacting and small-sample rules keeps a KPI and its tooltip identical and stops division by zero from ever reaching the page.

## D-068: Stat's delta has a sentiment, and its value can update live

**Decision.**

- **Direction and sentiment are separate (#173, G12).** `trend` sets the arrow; the new `sentiment` (`positive`, `negative`, `neutral`) sets the colour, emitted as `data-sentiment` on the delta. Unset, the colour follows the trend as before, so existing stats render the same. When `sentiment` is set, a hidden `positiveLabel` (Better) or `negativeLabel` (Worse) follows the direction label, so good and bad are never colour alone.
- **New and missing.** `deltaState: 'new'` shows a neutral "New" pill (`newLabel`) with no arrow; `'missing'` shows `—` with `missingLabel` (No data to compare) as its hidden text. `formatDelta` (D-067) returns the matching state.
- **Live values (G25).** `live` marks the value `data-live`. A small controller (`attachStatLive`, Alpine `apuiStat`, an effect in React and Vue) crossfades a changed value over 150 ms, instantly under reduced motion, and never lets the box shrink, so nothing beside it moves. The value has tabular figures and no live region: announcements are the page's job (G15), so a ticking number never chatters.
- KpiCard's `stat` object takes the same props.

**Why.** "Bounce rate down" is good news, and a Stat that colours by direction shows it as bad. Real-time numbers that reflow their row or announce every tick are unusable with a screen reader; the page announces meaningful changes once.

## D-069: Chart marks can be told apart without colour, and can filter the page

**Decision.**

- **Patterns (#170, G8).** `patterns: true` fills series 2 to 6 with a pattern over their colour, in the palette order: diagonal (135°), dots, horizontal lines, diagonal (45°), vertical lines; series 1 stays solid. It applies to bars, areas and donut slices, and to their legend keys. The ink is `--apui-chart-pattern`. Patterns are opt-in in 1.x so existing charts and the shared vectors don't change; the next major turns them on whenever more than one filled series shows.
- **Direct labels.** `directLabels: true` labels each line or area series at its last point with its name and value, moved apart so they never overlap, and each vertical bar with its value. Horizontal bars already have them.
- **Interactive marks (G9).** `dimension` (such as "Browser") makes bars, slices and horizontal rows buttons, at least 24 CSS px apart: an interactive bar chart's viewBox widens to 24 units a category, and its plot never draws a unit under one CSS px (D-064), so a narrow card scrolls it. A pressed horizontal row is outlined on its whole track, so a 0% bar still shows it, and in forced colors the outline is `Highlight`. Buttons: a click, Enter or Space dispatches a bubbling `mark-select` with `{ dimension, value, index, series }`, and the name ends with `selectHint` ("Press Enter to filter by {dimension}."). `selected` lists the categories already filtered (a string names a label, a number an index, as `at` does elsewhere): those marks are `aria-pressed="true"`. A mark without a category label is never a filter. Time charts' points are never dimension values, so line and area charts ignore `dimension`, and the Other row is never a filter.
- **One tab stop.** In an interactive chart only one mark is in the tab order; the arrow keys, Home and End move it, as in the heatmap (D-064). Left and Up go back, Right and Down forward, in the marks' order.

**Why.** Analytics filters the page from any value: a table cell, a bar, a slice or a country. Colour can't be the only way to tell series apart, and twenty bars must not be twenty tab stops.

## D-070: A bar chart can mark a threshold and a band

**Decision.**

- **Threshold (#169, G62).** `threshold: { at, label, below, above }` draws a labelled line at the start of category `at`. When `above` names the far side, every bar from the line on is series 2 (with its pattern when `patterns` is on), so a histogram of scores shows what counts as a bot; unnamed, the bars keep series 1, since nothing would say what the second color means. `below` and `above` name the two sides in the legend and in each bar's name.
- **Band.** `band: { start, end, label }` outlines the categories from `start` to `end` in `--apui-color-warning-border` and names them in the legend, such as "Borderline 60–69". It is an outline, so it never hides the bars' colours.
- **RTL.** The plot and its axis stay left to right (D-004). The threshold's label sits after the line in the reading direction, so it moves to the line's other side in RTL, and the legend mirrors.
- Histogram buckets are ordinary categories (`0–9`, `10–19`, …): the geometry has no binning, so the app's buckets and the table view agree.

**Why.** The bots report asks whether its threshold is in the right place; seeing the distribution with the threshold and the borderline band answers it.

## D-071: GeoMap is a tile map on the sequential ramp, beside its table

**Decision.**

- **Tiles, not outlines (#171, G6).** `GeoMap` draws equal tiles on a grid, each a country (ISO 3166-1 alpha-2) or a region (ISO 3166-2), coloured in five equal steps of `--apui-chart-sequential-1…5` like the heatmap, with a Fewer to More scale. Tiles make small countries as visible as large ones and need no map data or projection. A built-in world layout (`GEO_WORLD_TILES`: the UN members and common territories) and a US states layout (`GEO_US_TILES`) ship in `behavior/data`. `layout` is `auto` (the default: `us` when every code is a US state, `world` for countries, else `rank`), `world`, `us` or `rank` (rank order in a square-ish grid); the app's own region layout is the `tiles` prop, which overrides it, since a manifest prop has one type. Tile codes take `--apui-chart-sequential-N-foreground`, a 4.5:1 pair with each step.
- **The table stays primary.** GeoMap is the picture beside a Table that lists the same values (and has a `tabular` view of its own). Names come from `Intl.DisplayNames`, in the `locale` given. Values format as Chart's do (`prefix`, `suffix`, `notation`, and `locale`, D-067), and its strings are `strings`.
- **Codes.** Codes are upper-cased and `UK` is read as ISO's `GB`. A code the layout has no tile for is still in the table but doesn't stretch the scale.
- **Filtering.** With `dimension` set, tiles with a value are buttons firing `tile-select` with `{ dimension, code, value, index }`, `selected` presses them (a selected code without a value has no button, so the page's filter chip is what shows it), and the arrow keys move one tab stop across the grid (D-069). Interactive tiles are at least 24px with their 2px gaps (SC 2.5.8), so a world map on a narrow card scrolls rather than shrinking them. Without it the map is one image with a name.
- **States (G28).** `state: 'unknown'` greys the whole map with `unknownLabel` (No location data); `'unavailable'` greys it with `unavailableLabel` (Region not available) for sources that only give countries. A tile without a value is the empty step, never zero.
- **RTL.** A map isn't a reading order, so the tiles never mirror; the scale and the messages do.

**Why.** The audience report needs a location picture that works in light, dark, high contrast and on a phone, is keyboard-filterable, and carries no licensed geometry. A tile map does all of that and keeps the table, where exact values live, primary.

## D-072: DatePicker draws a comparison range, and can pick it

**Decision.**

- **On the same calendar (#174, G14).** `comparison` (two ISO dates) draws a second range beside the value: a 1.5px dashed edge in `--apui-chart-comparison` on the block sides of each day, closed with round caps at its start and end, over a 135° hatch of the same colour at 28%. Days carry `data-comparison`, `data-comparison-start` and `data-comparison-end`. Where it overlaps the value, the value's fill shows inside the dashed edge and the hatch steps aside, so the overlap reads as both and its text keeps 4.5:1. In forced colours the edge is CanvasText and the hatch is dropped.
- **Never colour or line alone.** Each day in the comparison is named "{date}, comparison range" (`comparisonLabel`, translatable). The grid's selection (`aria-selected`) stays the value's.
- **Picking a custom comparison.** `selecting: 'comparison'` (default `range`) makes a click, Enter or Space on a day set the comparison instead of the value; the calendar stays open and the arrow keys still move through the month. It fires `comparison-change` with the ISO dates: the first pick gives one date, the second ends it in either order, and a third starts over. `matchLength` makes one pick a whole comparison as long as the value ("Pick any range of the same length"). Unavailable days are never picked. The root and the grid carry `data-selecting="comparison"` meanwhile.
- **Additive.** A picker without `comparison` or `selecting` renders exactly as before. The machine keeps the props it doesn't know, so the comparison travels as `apui`-prefixed machine props and every stack gets it from `toDatePickerProps`; Livewire passes `comparison` as a prop and takes `comparison-change` (`wire:comparison-change`), React pairs it with `onComparisonChange`, Vue binds `v-model:comparison`.
- The GlobalBar's comparison Select (previous period, same period last year) works out those ranges itself; the calendar only draws and picks.
- **Bounds.** A same-length pick (`matchLength`) that would take in a day past `min` or `max`, or an unavailable day, is refused: the comparison stays as it was and nothing fires. Another month's filler days aren't marked as comparison days; they show it in their own month.

**Why.** Analytics' custom comparison is picked against the main range, so people need to see both on one calendar. A dashed, hatched run reads as "the other period" in charts too (`--apui-chart-comparison`), and naming each day keeps it usable without sight of the pattern.

## D-073: One announcer per page, fed by events

**Decision.**

- **One live region, owned by the shell (#175, G15).** `Announcer` renders two visually hidden regions with the page, empty: `polite` (role=status, aria-live=polite, aria-atomic) and `assertive` (aria-live=assertive). ReportShell includes one; elsewhere a page renders one. No widget, card or table speaks through a live region of its own while an Announcer is on the page.
- **A fallback only when nobody heard (1.1 review).** Components that can appear on pages without an Announcer keep a region of their own as a fallback: SaveStatus (D-059), DashboardGrid and the drag-and-drop engine (D-057). They dispatch the `announce` event first; the event is cancelable, an announcer calls `preventDefault()` on each event it speaks, and `announceFrom()` returns whether one did. Only when it returns `false` does the component write to its own region. So a page with an Announcer has one region speaking, and a page without one still hears the component. Every other component only dispatches.
- **Speaking is an event.** Anything dispatches a bubbling `announce` event, `detail: { message, politeness? }` (a bare string is read as the message): `announceFrom( element, message )` in `@artisanpack-ui/behavior`, `$dispatch( 'announce', { message } )` in Alpine, `$this->dispatch( 'announce', message: … )` from Livewire. The controller (`attachAnnouncer`, Alpine `apuiAnnouncer`, `useAnnouncer` in React and Vue) listens on `window`, so teleported popovers and drawers and Livewire's server dispatches reach it. With two announcers on a page the first attached reads each event once.
- **One sentence, not a stream.** Messages within `delay` (150 ms) are read as one utterance, in order, each once ("Filter added: Country is United States. Report updating."). An identical message later is read again: the region empties, then refills 100 ms later. `throttle` (default 0) spaces utterances of the same politeness; `clearAfter` (7 s) empties the region so a later read of the page finds nothing stale. Text is written as a fresh node each time.
- **The app decides what is worth saying.** The announcer only says it well. Analytics' rules: a filter change once; visitors right now only on a 20% change of at least 5, at most once a minute; each status change once; a Read summary button for the rest. `assertive` is only for errors that need attention now.
- The announce event is a contract, not a component event, so it isn't in the manifest's `events` (parity would expect each stack to emit it).

**Why.** A report page changes many numbers at once. Widgets announcing on their own talk over each other and over the reader; one region fed by events, gathering what arrives together, gives one sentence per change.

## D-074: GlobalBar holds the report's scope and filters, and the URL holds GlobalBar

**Decision.**

- **One bar for every report (#176, G17).** `GlobalBar` is a card above the PageHeader: row one sets the scope (the site picker, the date range with the dates it resolves to, the comparison with its dates, extra scope controls from the `scope` slot, the time zone and Copy link); row two narrows it (FilterChips reading "Country is United States", Add filter, and Clear all while a filter is active). It composes Combobox (the site, until ScopeSwitcher #150 lands), DatePicker (with the comparison range of #174), Select, FilterChip (#154), Button, DropdownMenu, Popover and Drawer; it adds no new control. Page actions (Export, Share) stay in the PageHeader.
- **The URL is the state.** `value` is a `ReportState` (`site`, `range`, `timeZone`, `comparison`, `filters`, `view`, `params`), read and written by `parseReportState` and `serializeReportState` in `behavior/data` (Livewire ports both): `site`; `range` (`today`, `7d`, `28d`, `90d`, `month`) or `from` and `to`; `tz`, written out so a shared link never shifts dates; `cmp` (`off`, `previous`, `year`) or `cmp_from` and `cmp_to`; `f=dimension:operator:value[,value…]`, repeatable, in order; `view.<widget>`; and every other parameter kept in order (a package's `bots=include`). Each part of a filter is percent-encoded on its own, so values holding `:` or `,` round-trip. The first `site`, `range`, `tz` and `cmp` win; an unknown preset or an invalid date falls back to the default (28 days, compared with the previous period); dates in the wrong order are swapped; a malformed filter is dropped, and so is one whose dimension isn't registered or whose operator its dimension doesn't take, when `dimensions` are given. The range and comparison are always written, so a link never depends on a default.
- **Dates.** `resolveReportRange(range, today)` (presets end today in the report's time zone; `reportToday(tz)` finds it) and `comparisonRange(range, comparison)`: `previous` is the period of the same length ending the day before; `year` the same dates a year earlier (29 February becomes the 28th).
- **Changes.** `value-change` carries `{ state, reason, filter }`, reason one of `site`, `range`, `comparison`, `filter-add`, `filter-change`, `filter-remove`, `filters-clear`, `mode`, `view`. Each committed change pushes one history entry (`pushReportState`), so Back undoes it; typing or moving through a calendar commits nothing. Click-to-filter (`toggleReportFilter`): the value already filtered removes it, another value of the same dimension replaces it, a new dimension adds it; several values go through Add filter, and read "is any of". (The prop and event follow the vocabulary's `value` / `value-change`, not a bare `change`.)
- **Dimensions.** Packages register `ReportDimension`s (`key`, `label`, `group`, `operators`, `operatorLabels`, `type`, `values`, `package`); `mergeReportDimensions` keeps the first registration of a key, and `groupReportDimensions` orders Add filter's groups. Operators default to `is`, `is_not`, `contains`, `not_contains`.
- **Overflow (G13).** Chips stay in one row; the controller (`attachGlobalBar`, Alpine `apuiGlobalBar`, React and Vue `useGlobalBar`) folds the rest into "+N more" (named "Show N more filters"), whose Popover keeps every folded chip removable and ends with Clear all and the total. One row is the design, so there is no rows option. The Popover may be teleported (Popover's `portal`, on by default): the controller finds its content through the more trigger's `aria-controls` and marks, observes and listens to it there. The filters row is a group named "Filters, N active". Values cut at 24 characters (`truncateReportValue`), with the full value in a Tooltip and in the chip's name.
- **Focus and announcements.** After a removal focus moves to the next chip, else the previous, else Add filter; after Clear all, to Add filter. A chip added from Add filter rings for 2 seconds and takes focus. The chips fold before focus moves, and a focused chip that folds (a resize, a chip added to a full row) hands focus to the more chip, so focus never drops to the page. The bar has no live region: it dispatches the bubbling `announce` event (`{ message, politeness }`) for the page's Announcer (D-073), one polite sentence per change (`reportChangeAnnouncement`: "Filter added: Country is any of United States, Germany. Report updating.").
- **Copy link** reads "Copied" for 2 seconds and announces it; without clipboard access the link panel opens with the URL selected. Either way the root fires a bubbling `link-copy` event, `{ url, copied }`, named apart from the native `copy` event (as Clipboard's `copied` is).
- **Report mode strip (G63).** `mode` (`{ label, description, action, href, icon }`) shows a strip under the bar: the warning soft colours, an icon, the bold label and the count, and the way back (a link, or a button firing `mode-exit`). It has no close button. It isn't a live region (D-073): when it appears or its text changes, the controller announces its text once through the page's Announcer; the strip a page loads with isn't announced.
- **Narrow.** GlobalBar is a size container: under 40rem of its own width it keeps the pickers without their dates, hides the time zone, extra controls and filters row, shows only Copy link's icon (its name kept), and shows "Filters (2)", which opens a bottom Drawer with Report scope, Site, Date range, Compare with and the filters; changes apply as they're made.
- **RTL.** The bar mirrors; dates, domains, URLs and the time zone sit in isolated spans and stay left to right.
- **The URL is untrusted on the server.** The parser keeps only well-formed parts (a time zone `Intl` doesn't know is dropped), but a Livewire update can send anything. Servers validate `dimension` and `operator` against the registered dimensions and map dimensions to columns through the registry, never use them as column names; authorize `site` against the user's sites; accept only known time zones; and cap the number of filters and values.

**Why.** Analytics, forms and ecommerce-analytics need the same scope and filter bar, and a report that can't be shared by its URL, or that loses the filters on Back, isn't trustworthy. Putting the contract in one pure module keeps the three stacks and Livewire's port reading the same links, and letting the page own the live region stops every widget from chattering.

## D-075: ReportShell is AppShell plus a page registry, the report slots and the page's states

**Decision.**

- **AppShell, not a new frame (#177, G18).** Standalone, the root is `.apui-app-shell.apui-report-shell` and reuses AppShell's parts, landmarks and skip link; AppShell's output doesn't change. ReportShell adds parts scoped `report-shell`: mobile-bar (nav-trigger, title, mobile-actions), global-bar (with the busy line inside it), notice, page-header, credit, nav (nav-list, nav-link, utility), state and announcer.
- **Pages come from a registry.** `pages` is a list of `{ id, label, href, icon?, group?, order?, package?, badge?, utility?, hidden? }` that the app and each package register. `sortReportPages`, `groupReportPages` and `currentReportPage` (`behavior/data`, ported to PHP by Livewire UI Components) order them by group (as `groups` lists them; ungrouped first, unlisted groups after, by id), then `order` (default 100), then label in the locale; a later registration of an id replaces an earlier one; `hidden` pages go; `utility` pages (Settings) come last. The current page matches an id, a path, or the longest href under the path, so drill-downs keep their report current. A package's page carries `creditLabel`, "Provided by {package}", under its header.
- **Order.** Standalone: mobile bar, GlobalBar, notice, PageHeader, credit, content. Embedded: PageHeader, credit, nav, GlobalBar, notice, content.
- **Page states.** `state`: `ready`, `loading` (content aria-busy; the bar and header never skeletons), `refreshing` (old content at 55% under a 3px indeterminate Progress that hangs in the gap under the bar, so nothing moves), `stale` (one `notice`, such as an info Alert), `empty` and `error` (`emptyState`, `errorState` replace the content).
- **Width.** 64rem and up: the sidebar. 48rem to 64rem: the sidebar's icons only, as AppShell's collapsed sidebar, by media query, with no collapse button. Under 48rem: no sidebar; the mobile bar's button opens the same navigation in a modal Drawer (`navOpen`, `nav-open-change`).
- **Embedded.** `embedded` hands the sidebar, the main landmark, the skip link and the page surface to the host. The navigation becomes underline links (not tabs: each opens a page) in a nav named with `label`, `aria-current=page` on the current one, with utility pages as ghost icon buttons at its end.
- **The Announcer lives in the shell** (D-073).

**Why.** Analytics, forms and ecommerce-analytics each need the same report frame, inside their own admin or another one, with packages adding pages to it. Building it on AppShell keeps one set of landmarks and looks; a registry with one ordering rule keeps the sidebar, the Drawer and the embedded links in step.

## D-076: WidgetFrame is the report widget's frame, scope and states included

**Decision.**

- **One frame for every report widget (#178, G19).** `WidgetFrame` is a Card (same surface, edge, radius and elevation) with a header that holds the title (a real heading at `headingLevel`, 3 by default, which also names the root), an optional `description`, an optional scope line and an optional read-only filter line, then a `status` and the `actions`; then the body and a `footer`. The analytics widgets, and forms' and ecommerce-analytics' report widgets, all render in it, so a widget looks the same on a report page, on an Overview and on a host's own page.
- **Scope travels with the widget.** Outside a report shell no global bar says what the numbers cover, so `scope` names the site, range and comparison ("acme.com · Last 28 days vs previous 28") and `reportHref` adds a Link to the full report, filtered the same way (`reportLabel`, "Open report" by default; analytics passes "Open in Analytics"). `filters` lists the filters as readable strings after a filter icon, as a list named `filtersLabel`, separated by generated middle dots with empty alt text so they are never read. Both lines are read-only: the global bar is where filters change. Inside the shell they're left out.
- **Two sizes, not five.** `size` is `compact` (12px padding, a body-sized title, one-line scope and filter lines that end in an ellipsis) or `full` (the card padding, a heading-sized title). These are the widget contract's names (`size: compact | full` on every analytics widget), so they don't follow the xs to xl scale and the manifest lists no `sizes`. The content decides what each size shows; the frame only sets spacing.
- **The shared states at widget scale.** `state` is `ready`, `loading`, `refreshing`, `stale`, `empty` or `error`:
  - `loading` puts `loadingState` (Skeletons in the content's final shape; three text lines when unset) in the body's `state` part, revealed after 300ms by a CSS animation delay so fast queries never flash, with hidden `loadingLabel` text.
  - `refreshing` keeps the old content at 55% opacity under a 3px indeterminate primary progress line, with an xs spinner and `refreshingLabel` ("Updating") as the status. Layout is frozen until the new content replaces the old in one paint. After the first load a widget is never `loading` again.
  - `stale` keeps the content at full strength with a soft info Badge (`staleLabel`, "Processing"); the footer says why and since when.
  - `empty` and `error` centre `emptyText`/`emptyState` and `error`/`errorState` in the body, the error in `--apui-color-error-text`. The state part is at least 120px (64px compact), so a widget keeps its size across states.
  - `loading` and `refreshing` set `aria-busy`. The frame never announces: the page's Announcer (D-073) says when new numbers land, once.
- **Motion.** The progress line runs in the reading direction and stops (full width, 60% opacity) under reduced motion; in forced colors it's Highlight on Canvas with a CanvasText outline, and the frame keeps a CanvasText edge.
- **Not DashboardWidget.** DashboardWidget (D-063, #153) stays the frame of a user-arranged DashboardGrid, with its grip, size chip, remove button and resize handle and its own loading, empty and error. WidgetFrame is for a widget whose place is fixed and adds the scope and filter lines, the status, and refreshing and stale. A report widget placed on a DashboardGrid renders its content in the DashboardWidget, never a WidgetFrame inside it. The two may merge in a later major.
- No behavior: the delay is CSS and the states are props, so the stacks only render markup.

**Why.** Analytics embeds the same widgets on its own pages and on a developer's page, and the canvas (G19) shows one frame for all of them. A widget shown without its range is misleading, a widget that blanks on every filter change makes the page jump, and a hundred widgets each announcing their own refresh would drown a screen reader.

## D-077: SummaryCallout is one sentence, labelled when AI wrote it

**Decision.**

- **One sentence before any chart (#178, G21).** `SummaryCallout` shows the page's answer as one sentence at body-lg, in default text. The figures and names it turns on are `<mark>`s in the default slot: semibold, `--apui-color-primary-soft-foreground` on `--apui-color-primary-soft`, so emphasis is never colour alone; Mark on MarkText in forced colors. It has no surface of its own and sits in a Card or a WidgetFrame's body.
- **AI is always labelled, and never mixed.** `variant: 'ai'` leads with the AI label, a soft secondary sm Badge with a sparkles icon and `aiLabel` ("AI"), then hidden `aiDescription` ("Written by AI"). `variant: 'plain'` (the default) is a rule-based sentence with no label. A callout never shows both, and AI text never appears without the label. When the AI fails, times out or doesn't match the report, the app shows the plain variant with a caption that says so.
- **Explain.** Setting `explain` adds a ghost, primary, xs Button (info icon, `explainLabel`) that opens a Popover (`explainTitle`, "How this summary was written"): the figures behind the sentence as a list, a note, and actions such as Copy summary (Clipboard) and Use the plain summary. It reuses Popover's machine (`open`, `open-change`), so there's no new behavior. The button's ghost padding is pulled back so its text lines up with the sentence.
- **Writing.** `state: 'writing'` swaps the sentence for two Skeleton text lines (92% and 64%) and shows an xs spinner with `writingLabel` ("Writing summary…") in the meta row; the root is `aria-busy`. The status is visible text, not a live region; the page's Announcer reads the sentence once it lands.
- **Caption.** `caption` says where the sentence came from ("Written by AI from this report's totals. No visitor-level data is sent.", "Summary from the numbers below"), muted body-sm in the meta row.
- **Translation.** Sentences are whole translatable strings with placeholders, so translators can reorder them; the callout never assembles one from fragments.
- **AI text is untrusted.** Report data (page titles, campaigns, referrers) reaches the prompt, so the model can echo markup. The AI returns the sentence as text segments with a `mark` flag; each is escaped and the app adds the `<mark>`s. AI output is never rendered as HTML, and `strip_tags` with an allow-list isn't a sanitizer.

**Why.** The Overview leads with the answer (analytics#163), and other report packages will too. People must always be able to tell AI text from computed text and check every number it quotes; a callout that shows both, or hides where its numbers came from, undermines the report it sits on.

## D-078: LiveIndicator says whether a view is live, and how old its numbers are

**Decision.**

- **One status, five states (#179, G22).** `LiveIndicator` is a dot and one line of text for a view that updates on its own. `state` is `live` (updating on its own), `paused` (by the reader, or after a long idle), `hidden` (paused because the tab is hidden), `updating` (an update is on its way, such as when the tab comes back) or `error` (the last update failed; the numbers shown are the last good ones). The text always names the state: "Live · updated 3s ago", "Paused · updated 2m ago", "Live · paused while this tab is hidden", "Live · updating…", "Live · last updated 45s ago". The dot reinforces it in color and shape: a pulsing success dot while live, an info dot while updating, a hollow muted ring while paused or hidden, a warning dot and warning text on error.
- **The age of the data.** `updatedAt` gives live, paused and error a short relative time in the locale (`Intl.RelativeTimeFormat`, narrow style): "just now" under 2 seconds, then seconds, minutes, hours and days. It refreshes every second under a minute and every 30 seconds after, in tabular figures, so nothing beside it moves. React and Vue show it after mount, so a server render hydrates without a mismatch.
- **No live region (D-073).** Each pause, failure and resume is announced once through the page's Announcer, as a bubbling `announce` event from the root: "Live updates paused.", "Live updates failed. Retrying in 10 seconds." (`retryIn`) and "Live updates resumed." after a pause or a failure. `hidden`, `updating` and the ticking time are never announced, and `hidden` doesn't count as a change, so a failure the tab was hidden through still announces the resume. The state a view loads with isn't announced. `announce: false` turns it off for a second indicator of the same feed; `labels` names the feed ("Realtime paused.").
- **Motion.** The pulse is a ring growing from a still dot. It stops under reduced motion and in forced colors; the dot stays.
- **One controller.** `attachLiveIndicator` reads `data-state`, `data-updated-at` and `data-retry-in` from the root, so a Livewire morph drives it (Alpine `apuiLiveIndicator`, with `set()` for `visibilitychange`, which Livewire can't see). React and Vue use `useLiveIndicator`, which returns the text. Polling stays the page's job: the analytics rules (5 seconds while visible, stop while hidden, retry after 10, 20 and 30 seconds, pause after 30 minutes idle) live in its docs and the realtime example.

**Why.** Realtime and the Overview's teaser need a status that says whether the numbers are still moving and how old they are, without a ticking live region chattering at screen-reader users. One status with the Announcer's rules gives every live widget the same states and the same "once each" announcements.

## D-079: EventLog is a batched, capped list that holds still while you read it

**Decision.**

- **One store, one controller (#180, G23).** `createEventLog` in `behavior/data` holds the rows, the waiting queue, the rate and the pause reasons, with no DOM; `attachEventLog` renders its rows into a server-rendered shell and every stack uses it (Alpine `apuiEventLog`, React and Vue `useEventLog`), so order, grouping and timing are identical. The controller owns the list's children: Livewire keeps the list `wire:ignore`, React and Vue render it empty. A server may render the first rows (`eventLogRows(entries)`) in the same markup; the controller takes them over by `data-id`.
- **Batched inserts.** New events reach the list at most once per `interval` (1000 ms), together, newest first, each marked `data-new` for `highlight` ms (a fading primary-soft tint; no fade under reduced motion; an outline in forced colors). The first rows a log starts with are shown at once and not marked new. Rows never slide.
- **Grouped repeats.** Over `groupAbove` events a minute (60, counted in one-second buckets over the last minute), repeats with the same `key` (type and target by default) within `groupWindow` (10 s) become one group row, "+12 page views /pricing · last 10s", which keeps gathering, moving to the top as it does. A single row already on screen is never rewritten into a group. A group's word comes from the entry's `pluralLabel` (a string, or one per `Intl.PluralRules` category).
- **Pausing.** Hovering the list or the new-events button (mouse or pen, not touch), or the Pause button, holds new rows back (the rows hold nothing to focus, so keyboard users use the button; the store's `focus` reason is for rows that do); each is its own reason and the log resumes when none holds. Waiting rows show behind "N new events · Show", which lets them all in and moves focus to the Pause button. `paused` is the user's pause only (Pause button and Show fire `paused-change`); hovering and focus never change it.
- **Bounded.** At most `cap` rows (50) are shown and at most `cap` wait; the new-events count still counts every event. Ids are taken once (the last four caps' worth are remembered), so a stack can pass the whole latest list on every poll.
- **Never announced.** The list is an ordered list, not a live region and not `role="log"` (which is live): new rows are never announced (analytics#163), and neither is pausing: the status line and the Pause button's name say it. There are no single-key shortcuts.
- **Untrusted events.** An event dated more than five minutes past now is dropped, so a forged time can't pin rows to the top; servers send the time they received an event, not the visitor's clock. A push works through at most its newest `cap × 20` events (the rest only count toward `pending`), and servers limit each push. The first rows are seeded as rendered: never grouped, never counted toward the rate, and shown even when the log starts paused. Ids already shown or waiting are never taken in twice.
- **Text only.** Rows hold the event, its page or name, short meta (country code, device class) and an icon name; no visitor ids, IP addresses or user agents. Every value is set as text; targets and meta sit in `<bdi>`, so paths stay left to right in RTL.
- **Strings.** Every text is in `strings` (`EVENT_LOG_STRINGS`); counted ones take `Zero`, `One`, `Two`, `Few` and `Many` forms, as SaveStatus's do, and a translated base string covers every count its forms don't.

**Why.** The realtime report streams events faster than anyone can read; a log that inserts on every event, or announces each one, is unusable with a screen reader and hard to follow by eye. Batching, grouping and holding still while read keep it useful at 140 events a minute, and one controller keeps the three stacks from drifting.

## D-080: Timeline groups one person's sessions by day, then device

**Decision.**

- **A variant, from data (#180, G26).** `variant: 'sessions'` renders the `days` prop instead of `items`: day (a heading at `headingLevel`, default 3) → devices (a rail with the device's icon and a line to its last session, then its class, browser family and OS) → sessions (small cards: the time range, an optional badge such as a goal, the facts, and the events oldest first). Days, devices and sessions are newest first. The other variants and their output are unchanged.
- **One grouping helper.** `groupTimelineSessions(sessions, { locale, timeZone })` in `behavior/data` turns a flat list into `days`: days in the time zone, named with `dateStyle: 'full'`; devices by their newest session; a session's time from `formatRange`; events sorted by time. Livewire ports it to PHP with the same rules.
- **Linked sessions.** A session from before sign-in that was linked to the person (`linked`) has a dashed edge and the outline badge `linkedLabel` ("Before sign-in · linked") with a link icon, so the difference is never only the line.
- **Values.** Facts are `{ label?, value }`; the value sits in a `<bdi>` in mono, so a landing path stays left to right; the time range is isolated left to right as well. Devices show their class, browser family and OS, never a raw user agent. Every value is text.

**Why.** The per-user timeline answers "who is this person and what have they done?" across devices and sessions; a flat list of events loses which visit and device each belongs to. Grouping in one helper keeps the order and the day boundaries (time zones included) the same in every stack.

## D-081: RestrictedValue says a value is hidden, and never carries it

**Decision.**

- **A new component (#181, G27), not a Badge variant.** `RestrictedValue` is a lock and one line of text that says what is hidden from this viewer and what would show it ("Name and email need the 'View user-level data' ability"). Badge labels a status of something that is there; this stands in for something that isn't, so it gets its own name, its own text default and no colours. Its props are `text` (the default slot replaces it), `variant` and `classes`.
- **Two variants.** `inline` (the default) is a small pill (sunken fill, dashed edge, full radius, caption text) under a name or in a summary. `notice` is one line, with no fill or edge, above the table or list it applies to.
- **Once per view.** A notice above a table covers every row: the table shows what the viewer may see (keys, counts) and no column of placeholders, blurred names or masked values. Screen readers hear it once.
- **Never the value.** There is no `value` prop, no slot for it, and no attribute, title, tooltip or hidden text that could hold it. The server leaves the value out of the response; the component only says that it did. It's presentation, not access control.
- **Plain text.** Not a control or a live region; the lock is hidden from screen readers and the words carry the meaning. Text keeps 4.5:1 on its fill in every theme.

**Why.** Analytics hides names and emails from viewers without the user-level ability (analytics#166, #153). A placeholder per row is noise for screen readers and invites putting the real value in the page "just hidden"; one sentence that names what would show it is clearer and leaves nothing to leak.

## D-082: LockedField shows a setting the config fixes, read-only and explained

**Decision.**

- **A new component (#181, G61), not an Input state.** `LockedField` shows the value a config file sets where the setting would be edited, whatever control would normally edit it (a radio group, a toggle, a select), so it can't be a state of one of them. It borrows Input's field anatomy (label, box, a line under it) and heights (`size` sm or md).
- **Read-only, never disabled.** The value is a native `input` with `readonly` and no `name`: it's in the tab order, read as read-only with its label, keeps 4.5:1, and is never submitted. A disabled control can't be focused and doesn't say why.
- **It never looks editable.** The box is on `--apui-surface-sunken` with a `--apui-border-muted` edge, a lock at the start, no hover change and a default cursor; keyboard focus still shows the focus ring. In forced colors the edge is dashed GrayText.
- **It says what fixes it.** A "Set in config" badge (`badgeLabel`, `badge: false` hides it) and a reason line: "Fixed in {file} ({source}), so it can't be changed here." (`reasonWithFileLabel`) or "Fixed by {source}, …" (`reasonLabel`), one translatable sentence each so a translation can reorder the placeholders. The file and key are `source` parts: code, `dir="ltr"`, isolated. `lockedFieldReason` (`behavior/data`) splits the sentence into text and code segments so every stack renders it the same way, as text, never HTML. `reason` replaces the built line for a value fixed by something else ("Analytics always honors Global Privacy Control").
- **Described, not announced.** The control is `aria-describedby` the badge and the reason.
- **The server enforces it.** The lock is presentation: a request that changes a setting the config fixes is refused on the server.

**Why.** Analytics lets the config file fix the tenant resolver, consent resolver, retention, user tracking and forwarders (analytics#166, #178). People need to see the effective value where they'd look for it, know why they can't change it and where it's set, without a control that looks broken or silently ignores them.

## D-083: TruncateMiddle cuts in CSS, from a split the helpers make, and names the whole value once

**Decision.**

- **Two spans and an ellipsis in CSS (#182, G38).** `truncateMiddleParts(value, { kind, end })` splits the value into a `start` and an `end` whose text joined is the value; the root is an inline flex box, `start` takes `text-overflow: ellipsis` and gives way first, `end` keeps the slug. The cut follows the column's width with no measuring to place it, so a server render is already right and a table column resizes without script. `end` defaults to 16 characters: a path keeps its last segment with its slash when it fits, else its last characters; `kind: 'text'` keeps the last words. Graphemes are never split (`Intl.Segmenter`). `truncateMiddle(value, max)` is the fixed-length cut for places without layout (emails, CSV, a title).
- **The name is a hidden label.** Start and end are flex items, so a name computed from them reads a space at the cut. A visually hidden `label` part holds the whole value and is the accessible name, once; start and end are `aria-hidden`. The label is `user-select: none`, so copying what shows gives the value whole.
- **The Tooltip is Tooltip's look, not its machine.** `attachTruncateMiddle` (Alpine `apuiTruncateMiddle`, React and Vue `useTruncateMiddle`) measures with a ResizeObserver and a MutationObserver (a morph that changes the value), sets `data-truncated` and dispatches `truncated-change` (`{ truncated }`). While cut it shows the whole value in a `.apui-tooltip` part: on hover after 400ms, at once on keyboard focus, hoverable (WCAG 1.4.13), Escape and blur hide it. It's `aria-hidden` and never linked with `aria-describedby`, because the name already carries the value and Zag's tooltip would describe it a second time. Text is set with `textContent`, never as markup.
- **A tab stop only when it's needed.** Inside a link, a button or a widget cell that takes focus (a grid cell, option or tab, roving ones included), that control's focus shows the Tooltip; any other element with a tabindex, such as `<main tabindex="-1">` or a dialog, is a container, not the control. On its own and cut, the root gets `tabindex="0"`; the controller removes it when the value fits again and on destroy.
- **Direction.** A path is `dir="ltr"` and isolated in any page direction (D-004); text is `dir="auto"` and cut from its own end.

**Why.** Analytics' page tables (#173) show long paths whose folder and slug both matter; an end-ellipsis hides the slug, and a measured, script-placed cut flickers on every resize and morph. Splitting once and letting CSS cut keeps it stable, and one hidden label keeps the name exact.

## D-084: ConditionBuilder rows come from the registry, and the server never trusts them

**Decision.**

- **The shape (#183, G50).** A condition is `{ id, property, operator, value }`, the value always a string. A property is GlobalBar's dimension shape (D-074) with a value type: `{ key, label, type, operators, operatorLabels, values, group, filterable, package }`, where `type` is `text`, `url`, `number`, `enum` or `boolean`. Text and URL take GlobalBar's operator keys plus `starts_with`; numbers take `eq`, `neq`, `gt`, `gte`, `lt`, `lte`; enums `is` and `is_not`; booleans `is`. A property may list its own operators. `filterable: false` properties are never offered, and the first registration of a key wins.
- **The value control follows the type** (`conditionValueControl`): an Input (number, or url kept left to right), a Select for enums and booleans, a Combobox for more than 12 values.
- **One set of rules in `data/conditions`.** `addCondition` and `removeCondition` respect `max` and `min`; `updateCondition` keeps a row's operator when the new property takes it and its value only when the type is the same and an enum still lists it; `validateConditions` returns per-row messages keyed by id; `describeCondition`, `conditionRowLabel` and `conditionRemoveLabel` give the text. The stacks hold the rows (`apuiConditionBuilder` entangled with `wire:model`, React and Vue `useConditionBuilder`) and Livewire ports the helpers to PHP.
- **Focus and announcements follow the DOM.** `attachConditionBuilder` watches the rows: after Add, focus moves to the new row's property; after a removal, to the next row's first control, else Add, or the previous row while Add is hidden or disabled. "Condition added." and "Condition removed." go to the page's Announcer (D-073) through the bubbling `announce` event; nothing is announced or focused on load.
- **Layout.** A grid of property, operator, value and remove, the field labels shown as column headers on the first row only (later rows keep them for screen readers); under 36rem of its own width the fields stack and every row shows its labels.
- **Untrusted on the server.** Conditions come from a browser. The server runs `sanitizeConditions` with its own `max` and `maxLength` (1000 by default): it keeps at most `max` rows, cuts each value, replaces unsafe ids and empties an unknown property or operator rather than dropping the row. Then it runs `validateConditions` and rejects the request when it reports anything (its result has no prototype, so an id such as `__proto__` can't hide a row). It maps properties to columns or JSON paths through the registry, and never uses a key or value as SQL or a column name.

**Why.** Goal types and funnel steps (#175, #176) need the same "property, operator, value" rows that forms and ecommerce-analytics will reuse; one shape aligned with GlobalBar's keeps a registry usable by both, and one set of helpers keeps three stacks and the PHP port agreeing on what a valid condition is.

## D-085: SettingsLayout saves a section at a time, from one save bar that guards leaving

**Decision.**

- **A page, not a new frame (#184, G60).** `SettingsLayout` sits in AppShell's (or ReportShell's) content: a navigation column holding a Menu (`sections`, `current`, `aria-current="page"`), then the body: header (title at `headingLevel`, description), summary, content and the save bar. Under 48rem the navigation becomes a row of underline links above the body that scrolls sideways, and the bar sits flush with the bottom.
- **Sections with a description column.** `SettingsSection` is a `section` named by its title, with a header column (12rem to 18rem: title, a soft info "Changed" badge with `changed`, a description) beside its content (at least 20rem). The columns wrap with flex and no query, so a section is right wherever it's placed. Sections follow each other in a Card, divided by a muted line.
- **Changes wait for Save.** Every change in a section, toggles included, waits for Save, so nothing changes by accident. One save bar per page: a region named "Unsaved changes", hidden while clean, that appears on the first change and sticks 16px above the bottom of the viewport. Its `data-state` is clean, dirty, invalid or saving, with `data-changes` and `data-errors`; it reads "2 unsaved changes", "2 unsaved changes · 2 to fix" or "Saving…", with Discard and Save changes. The text and plural forms come from `data/settings-layout` (`settingsSaveBarStatus`, `settingsErrorsTitle`, `settingsLeaveDescription`, `settingsChangeText`, `SETTINGS_LAYOUT_STRINGS`), ported to PHP by Livewire UI Components.
- **Errors in three places.** A failed save lists its errors in an alert ValidationSummary at the top ("2 things to fix before saving"), each linked to its field; each field shows its own; the bar counts them in words. `errors` takes ValidationSummary's shape, and Livewire defaults to `$errors`.
- **The bar is read once.** When the bar first appears (never on load), the page's Announcer (D-073) reads "2 unsaved changes. Save or discard them with the bar at the bottom of the page." Later counts aren't announced.
- **Leaving asks first.** `attachSettingsLayout` (Alpine `apuiSettingsLayout`, React and Vue `useSettingsLayout`) reads the bar's attributes and, while dirty, holds a link click that leaves the page (same tab, no modifier keys, not a download or a jump within the page, not in the bar, not `data-settings-guard="off"`), stopping it before `wire:navigate` or a router acts on it, and cancels `livewire:navigate`. It dispatches `leave-request` (`{ href }`) and the stack opens the leave Dialog: "Leave without saving?", "2 unsaved changes in What gets tracked.", the list of changes, then Stay (focus back on the link), Discard and leave, and Save and leave (saves, then leaves only if the bar is clean). `leave` (`{ href, action }`) is cancelable. A reload or tab close gets the browser's own prompt through `beforeunload`. `guard: false` turns it all off.
- **Config-fixed values are LockedFields (D-082)**, which Save skips.
- **The guard is a courtesy.** The server saves only what it's sent, and validates it.

**Why.** Analytics' settings (#178) group by task and save per group, with values the config can fix; forms and ecommerce-analytics need the same page. One bar, one rule for when changes apply, and one guard keep people from losing changes or changing tracking by accident, in every stack.

## D-086: Email templates render from one document, in fixed colours, to an HTML part and a plain-text part

**Decision.**

- **One document, two parts (#185, G79).** An email is `{ lang, dir, subject, preheader, brand, title, subtitle, blocks, footer }`, its blocks `stats`, `summary` (with an AI badge), `notice` (info or warning), `rows`, `paragraph` and `button`. `renderEmailHtml` and `renderEmailText` (`behavior/data/email`) write both parts from it, so they can't drift; Livewire UI Components ports them to PHP for Blade mail views, and React and Vue call them on the server. A block with nothing to show is left out.
- **Fixed colours from the tokens.** The tokens build writes an email palette (`@artisanpack-ui/tokens/email`, `email/php`): each role (page, card, text, muted, border, link, positive, negative, button, badge, info, warning and their text and edges) resolved from a semantic token to hex, for light and dark. The tokens' tests hold every text role to 4.5:1 on the card and the page, and the button's text to 4.5:1 on the button. A brand preset passes hex overrides; anything else is ignored.
- **Written for email clients.** Tables with inline styles; the brand face then system faces, no web font; at most 600px and fluid; headline numbers as inline blocks that wrap from four across to two at 360px with no media query, with ghost tables for Outlook; a hidden preheader; a bulletproof button (a padded link in a coloured cell, VML for Outlook for Windows).
- **Light by default, dark where the client asks.** `color-scheme` meta tags and a `<style>` block of `!important` role-class rules under `prefers-color-scheme: dark`, repeated under `[data-ogsc]` and `[data-ogsb]` for Outlook.com. Clients that invert colours themselves get the light palette. `theme: 'dark'` writes the dark palette inline for previews.
- **RTL.** `dir` and `lang` on the document; alignment, the notice's edge and the button follow it; labels and values are `dir="auto"` and changes `dir="ltr"`.
- **Never colour alone.** A change shows an aria-hidden ▲ or ▼ beside its signed figure; the plain-text part says "up 12.4%" (`EMAIL_STRINGS`, translatable).
- **Untrusted content.** Every value is escaped; only `http:`, `https:` and `mailto:` addresses are linked, anything else shows as text, and a button without one isn't rendered. `emailUnsubscribeHeaders` builds List-Unsubscribe and one-click List-Unsubscribe-Post from an `https:` address only.

**Why.** Analytics' digest (#180), and forms' and ecommerce-analytics' notifications after it, need emails that look like the design system in clients that read no custom properties, no classes and often no media queries, in light and dark, LTR and RTL, with a plain-text part that says the same thing. One document and the token palette keep every package's emails and both parts in step.

## D-087: A long chart axis keeps every nth label, from its width or `labelEvery`

**Decision.**

- **The width decides by default (#188).** `chartGeometry` estimates the longest x-axis label at 6.6 viewBox units a character (the 11px axis type at about 0.6em) plus an 8-unit gap, and divides by the distance between two categories (the bar slot, or the step between line points). The result, rounded up, is how many categories apart two labels must be. When it's 1, every label is kept, so short axes and the shared vectors don't change.
- **`labelEvery` overrides it.** A whole number above 0 labels every nth category, such as 7 for weekly labels on a daily axis. Anything else is ignored. Apps know their axis's rhythm (weeks, months) better than a width estimate does, and the width alone can't pick a calendar-friendly step.
- **First and last always.** `categories` keeps the first label, every nth after it, and the last. A kept label closer to the last than the width allows (or than `labelEvery`, if that's smaller) is dropped. Both ends stay even when the width can't fit them, such as two labels on a very narrow chart, so the ends can still overlap there; a Livewire port keeps the same rule.
- **Only the axis thins.** Marks, points, tooltips and the table keep every category, so nothing is lost to a screen reader or a hover. The heatmap keeps its own column rule (every 6th of 24 hours).
- **An estimate, not a measurement.** The geometry runs on the server too (Livewire's `ChartGeometry` port), where nothing can be measured, so it estimates from the character count. Livewire ports `chartLabelSpacing` and reads the new shared vectors.

**Why.** Analytics 2.0's daily trends over 28 and 90 days overlapped their labels into an unreadable band. The axis should read like the analytics canvas (17 Nov, 1 Dec, 14 Dec) without every consumer thinning labels itself.

## D-088: Navigation item heights follow density; the collapsed sidebar width is a token

**Decision.**

- **A named exception to "density never changes control sizes" (#147).** Navigation items are rows people scan and tap, more like table rows than controls. In comfortable density, top-level items are 44px and sub-menu items 40px. `--apui-nav-item-height` is `control-height.sm` (28px) compact, `control-height.md` (36px) by default and a literal 44px comfortable, so comfortable density meets the 44px touch size under every preset. Like FilterChip's minimum ([D-061](#d-061-filterchip-owns-a-popover-panel-and-grows-to-44px-in-comfortable-density), the first named exception), it isn't `control-height.lg`, which presets such as Ledger shrink to 38px. `--apui-nav-group-height`, a sub-menu's items, is 28px compact and by default and 40px comfortable. Both are semantic density tokens with per-mode values a preset can change, like `row.height`.
- **Menu reads them** for its items and its sub-menu items, in AppShell's sidebar and anywhere else, in every stack. Buttons, inputs and other controls keep their size in every density.
- **`--apui-sidebar-width-collapsed` is a component token** (64px), beside `--apui-sidebar-width`. AppShell and ReportShell read it without a fallback.

**Why.** The fixed 36px nav item was below the 44px touch size in the density meant for touch, and neither size could follow density or be changed by an app without overriding component CSS. The labelled rail (#148) builds on the same item height.


## D-089: Glass has three levels, a scrim, and tokens that keep it AA over any photo

**Decision.**

- **Three levels (#145).** `data-surface` takes `glass-subtle` (chrome over imagery: sidebar, header, tab bar), `glass` (content, unchanged at 80%) and `glass-strong` (overlays: menus, dialogs, sheets, Spotlight) on every component that took `glass`, in every stack. Dark is 62%, 80% and 88% of the glass gray. Light's subtle level is 72%, not 62%: at 62% light muted text on an inset falls to 4.4:1 over a black spot. `glass-strong` blurs with `--apui-surface-glass-blur-lg` (32px), so an overlay blurs harder than the glass under it.
- **The scrim is a token.** `--apui-backdrop-scrim` goes over the photo behind the glass: dark gray at 12% lightness and 45% (light: near-white at 45%). 45% is the floor the contrast test measures; apps can go up to 58% for busier imagery. In high contrast it is transparent, because every level is opaque there.
- **The glass rule swaps tokens in, from the theme.** `glass.css` sets `[data-surface^='glass']` for everything inside a pane: muted and subtle text take `--apui-text-muted-glass`; control edges take `--apui-border-default-glass` (dark gray-400, light gray-600); the sunken surface becomes `--apui-surface-glass-inset` (black at 22% in dark, the glass gray at 3% in light, where more would drop the focus ring under 3:1 on it), so wells read as wells rather than holes; role text takes `--apui-color-{c}-text-glass` (dark: the 300 step, neutral keeps gray-200; light: the 800 step); on the subtle level status and accent text step up again to `-text-glass-subtle` (dark: the 200 step); chart series, the Other bar and hatching take `--apui-chart-{mark}-glass`. These are theme tokens, like `--apui-text-muted-glass` before them, because the step-up runs the other way in light, and high contrast maps each one back to the opaque value. A `-glass` token never aliases a token the glass rule swaps (it names the ramp step or a literal), or a theme or preset set on the glass element itself would make a `var()` cycle.
- **Measured step-ups, beyond the issue's list.** Dark series 1, 3 and 5 fall to 1.6 to 1.8:1 on the subtle level; so does series 4 (2.9:1), so it steps up too. In light it's series 2, 4 and 6 (1.3 to 1.4:1), and high contrast uses light's darker 2, 4 and 6 so glass holds 3:1 on white. Other and hatching (gray-500) fall to 2.3 to 3.0:1 on the subtle and content levels, so they take gray-400 in dark and gray-600 in light; the comparison line and the ramp ends hold as they are.
- **The panes read the level.** Each glass component paints from the private `--apui-_glass` and `--apui-_glass-blur`, which `glass.css` sets per level; their fallbacks (reduced transparency, no `backdrop-filter`, forced colors) cover every level.
- **Presets follow.** Harbor's primary is ink, so its `primary-text-glass` is the neutral one; Ledger's is its own blue (light) and its hover step (dark). Generated brand presets re-hue the new tinted values with the rest.
- **Tested by script.** The contrast check measures every level over white, black, yellow, cyan, red and green spots under the scrim, in every theme and preset: text and muted text 4.5:1 on the level and on the inset over it, edges and focus 3:1 (focus on the inset too), every role's glass text 4.5:1, and every glass series and chart mark 3:1.
- **Not adopted:** the 1px white top highlight at 8%. It is close to "no rim lighting", so apps keep it locally until the system decides.

**Why.** Glass was only AA where the photo under it happened to be calm. The Personal Dashboard 3.0 shell runs dark-only with every surface on glass over a photo, and needed levels for chrome, content and overlays that hold over any picture without per-app overrides.

## D-090: SegmentedControl is a radio group of native radios, not Tabs

**Decision.**

- **A setting, not a view (#152).** Choosing one of a few options (Pinned / Daily / None, a density) used to mean Tabs, whose tab and tabpanel semantics are wrong for a setting. SegmentedControl is `role="radiogroup"` on its track, named by its label, with a native `input type="radio"` (the radio role) in each segment.
- **Native radios, no widget.** The platform gives the single tab stop, arrow keys that follow the text direction (ArrowLeft moves forward under RTL, checked in Chromium), skipping disabled segments, and a value that submits with a form under its `name`. That's RadioGroup's approach (#53), so no behavior widget is added.
- **API.** `options` (strings or `{ value, label, icon, disabled }`), `value` (`defaultValue` in React), `label` and `hideLabel`, `hint`, `error`, `invalid`, `disabled`, `required`, `size` (sm · md · lg), `fullWidth`, `classes`, and Livewire's `errorField`. Parts: root, label, required, track, item, control, icon, itemText, hint, error. Every segment has text; an icon is decorative.
- **Look.** Segments sit 2px inside a track on the sunken surface, like segmented Tabs. The track is the control height, so an sm segment is 24px, and never less where a preset shortens sm (WCAG 2.5.8). In comfortable density each segment grows to at least 44px, like FilterChip (D-061). The checked segment is raised and carries a 3:1 `--apui-border-default` edge, so the choice never rests on the fill alone. On glass the track becomes `--apui-surface-glass-inset` through the glass rule (D-089). `--apui-segmented-control-radius` is its component token.
- **RadioGroup's `segmented` variant stays** for a fieldset of joined options in a form; SegmentedControl is the compact setting control.

**Why.** A settings row needs a compact, one-tab-stop choice that announces as a radio group and posts with a form, and that works on the glass shell (#145).

## D-091: Built-in strings are tables, and the catalogue is generated from them

**Decision.**

- **Tables, never inline (#128).** Every string the behavior package writes itself (names, hints, announcements, errors) sits in an exported table such as `COMBOBOX_LABELS` or `CONDITION_STRINGS`, and the components take replacements through `labels`, `strings`, `translations` or a `*Label` prop, as D-019 set out. Inline English fallbacks were moved into tables: `DATE_PICKER_LABELS`, `TOAST_LABELS`, `IMAGE_LIBRARY_STRINGS` and `GEO_US_NAMES` are new.
- **One registry.** `BEHAVIOR_STRINGS` collects every table by component. A new table is added there, or the catalogue doesn't see it.
- **Laravel JSON catalogues.** `packages/behavior/lang/en.json` is generated from the registry (`npm run i18n:extract`): the English text is the key and maps to itself, as in the React and Vue packages. Strings with no text of their own (`—`, `{a} {b}`) and key bindings (`mod+k`) are left out; strings whose punctuation a locale changes (`{label}: {value}`, `, `) are kept (D-093). Placeholders keep each table's own syntax (`{count}`, or `:count` in the form editors), and a translation must keep the same ones.
- **Loading and overriding.** The catalogues ship as `@artisanpack-ui/behavior/lang/<locale>.json`. `translateStrings(table, catalogue)` returns a table with every string looked up (`translateText` for one string), so an app spreads its own overrides over a package catalogue and passes the result to the components. Livewire keeps translating through `__()` with the same English keys.
- **CI.** `npm run i18n:check` fails when `en.json` is stale, or a locale file is missing keys, has extra or empty ones, or changes a string's placeholders.
- **Known limits.** Kbd's key caps (Ctrl, Esc, Del) stay as the keyboard prints them; only their text alternatives are translatable. Plural tables carry English's categories (`rate`, `rateOne`); a locale with more (Arabic's `few`, `many`) passes the extra category-suffixed names (`rateFew`) through the component's options, since the catalogue is keyed by English text. D-093 lets a catalogue carry those forms itself.

**Why.** The strings were already replaceable one prop at a time, but nothing listed them, so a stack couldn't tell when it missed one and the language issues had nothing to translate. A generated catalogue gives translators one file and makes a forgotten string fail CI.

## D-092: New components take their translatable strings through `strings`

**Decision.**

- **`strings` for new components (MANIFEST-11).** A component's table of replacement built-in strings is its `strings` prop (`strings` option in the behavior package), and the table it fills is a `*_STRINGS` constant with a `*Strings` type. The six 1.1 components that had taken `labels` are renamed before release: DashboardGrid, FilterChip, FunnelChart, GlobalBar, LiveIndicator and SaveStatus. In the behavior package `DASHBOARD_GRID_LABELS`, `FILTER_CHIP_LABELS`, `FUNNEL_CHART_LABELS`, `LIVE_INDICATOR_LABELS` and `SAVE_STATUS_LABELS` become `*_STRINGS` (their types `*Strings`, and `filterChipLabels` becomes `filterChipStrings`). They were never released, so there is no alias and no codemod rule.
- **Older `labels` props stay.** Components that shipped before 1.1 (Calendar, Kbd and Password, and the `labels` options of DatePicker, Combobox, Carousel and the rest in the behavior package) keep `labels`: renaming them would break apps for no gain. A `*Label` prop for one string is unchanged.
- **The gate.** A manifest test fails when a component that is new since 1.0 declares an object-typed `labels` prop.

**Why.** Six components new in 1.1 took `labels` and six took `strings`, so a page translating a report had to remember which was which per component, and D-064's "other components keep `labels`" contradicted GeoMap, EventLog, ConditionBuilder, Email and SettingsLayout. Unifying after the stacks implemented them would have been a breaking rename in three stacks.

## D-093: A catalogue carries extra plural forms with `|`, and punctuation-only strings are translatable

**Decision.**

- **Plural forms in the value (#128 follow-up).** The catalogue is keyed by English text, and English has two plural forms, so D-091 left Arabic's other four to component options. A translated value may now hold several forms separated by `|`, in Laravel's pluralization syntax: either one form per `Intl.PluralRules` category the locale has, in CLDR order (zero, one, two, few, many, other), or Laravel's explicit counts and ranges (`{0} …|[1,9] …|[10,*] …`), which are matched first. `pluralForm(text, count, locale)` in `behavior/i18n` picks the form; every plural helper (`eventLogPlural`, `settingsLayoutPlural`, SaveStatus's queued count, GlobalBar's more chip, LiveIndicator's retry, `conditionLimitText`) runs through it. A form may leave the number out ("two changes" is one word in Arabic) but never adds a placeholder. `i18n:check` checks that each `|` value has one form per category of its locale.
- **Singulars for every count string.** A count string has an English `One` form beside it (`limitOne`, `moreAccessibleOne`, `announceErrorOne`). An English `One` never shadows a translated base string, so a catalogue without the singular still reads in its language.
- **Locales.** Helpers that take a locale accept Laravel's form (`pt_BR`) as well as BCP 47: `normalizeLocale` turns `pt_BR` into `pt-BR` before `Intl` sees it, and the HTML email writes the BCP 47 tag.
- **Punctuation is translatable.** A string with punctuation outside its placeholders is in the catalogue: `{label}: {url}` (French puts a no-break space before the colon), the list separator `, ` (`、` in Japanese and Chinese, `، ` in Arabic), `+{count} {label}`. Strings that are only placeholders and spaces, or a lone dash (`—`), stay out.
- **Livewire.** Laravel's `trans_choice()` reads the same `|` syntax, so a Blade port passes the translated string to it with the count.

**Why.** With the base string doing every plural form, an Arabic page said "11 تغييرات" (the 3–10 form) for 11, 2 and 100, and a list joined with an ASCII comma in Japanese. Laravel apps already write plurals this way, so translators keep one syntax.
