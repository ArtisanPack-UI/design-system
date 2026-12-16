# ArtisanPack UI Design System

Token-driven design system for ArtisanPack UI: DTCG tokens, a plain-CSS component layer, theme presets, a shared behavior engine, and one component API for Livewire (Blade + Alpine), React and Vue. The plan lives in the GitHub issues (#1 to #89), grouped into phases 0 to 8.

## Read first

| File | Why |
|---|---|
| `contributing/decisions.md` | Settled decisions (D-001 onward). Don't relitigate them; supersede with a new entry if something must change |
| `contributing/inventory/vocabulary.md` | The unified API: props, parts, slots, events, component names |
| `contributing/inventory/parity-matrix.md` | Which components exist in which stack, and their issues |
| `contributing/inventory/token-audit.md` + `data/token-map.json` | Where existing tokens land in `--apui-*` |
| `design/README.md` | The visual spec (Phase 1). The target every token and component must match |
| `design/brand-book.md` | The design rules: tokens, color roles, type, spacing, density, focus, glass, RTL |
| `contributing/tokens/README.md` | The DTCG token schema, modes, presets, the brand generator, outputs and how to change tokens |
| `contributing/css-conventions.md` | How component CSS is written: layers, markup, tokens, RTL, focus |
| `packages/behavior/README.md` | The behavior engine (Zag + Floating UI, D-015), the Alpine adapter and the rules for Livewire: every part needs a stable server-rendered id, items need `wire:key` |
| `packages/testing/README.md` | The quality gates (D-016): fixtures from the manifest, `apui-gates check`, axe, parity helpers for Pest and Vitest, baselines |
| `contributing/figma.md` | The Figma variables and Reference page: generated from the tokens, synced one-way, never edited in Figma |
| `packages/codemods/README.md` | The upgrade rules (D-056): generated from the Phase 0 catalogue and the manifest plus `rules/curated.json`, applied by the React and Vue codemods and Livewire's `artisanpack:upgrade-ui`; the guides in `docs/upgrading/` are generated from them |

## Sources of truth

1. **Decisions and vocabulary** (`contributing/`) decide names and API.
2. **Design spec** (`design/`) decides how things look. Match its values, states and themes.
3. **DTCG tokens** in `packages/tokens/tokens/` are the source of truth for values in code (#20). Design changes arrive as diffs against that JSON. Run `npm run tokens` after editing it and commit the regenerated outputs (including the Figma payload); the tests check contrast and fidelity to `design/tokens/tokens.json`.
4. **Manifest** (#26) in `packages/manifest/components/<Name>.json` is the per-component API contract the parity tests check. Validate with `npm run validate --workspace @artisanpack-ui/manifest`; run `npm run manifest` after editing and commit `generated/manifests.php`, then `npm run fixtures --workspace @artisanpack-ui/testing` and commit `generated/fixtures/`. Docs examples sit next to it in `packages/manifest/examples/<Name>/`. A manifest change that renames or removes API also needs `npm run rules` and `npm run guides` in `@artisanpack-ui/codemods` (the build fails when they are stale).

If two of these disagree, stop and ask rather than picking one.

## Conventions

- **Namespace `apui` (D-002):** `.apui-<component>` root class, `--apui-*` custom properties, `@layer apui.reset, apui.tokens, apui.components, apui.utilities`. Never `ap-` in CSS (it collides with `visual-editor`).
- **Markup (#21):** one root class per component. Variants and state are data attributes: `data-variant`, `data-color`, `data-size`, `data-surface`, `data-state`, `data-invalid`, `data-disabled`. Parts carry `data-scope="<component>" data-part="<part>"`, matching Zag. Part names come from the vocabulary.
- **Tokens:** three tiers. Components read semantic and component tokens, never primitives. Themes reassign semantic tokens only. Presets (`packages/tokens/presets/`, `data-preset`) reassign semantic and component tokens, plus color ramps and the radius scale (D-010); brand presets come from `apui-generate-preset` (#27). Use the audit's names (`--apui-surface-page`, `--apui-text-default`, `--apui-border-muted`, `--apui-color-<c>-soft-foreground`, `--apui-elevation-*`, `--apui-space-4` = 16px).
- **No Tailwind dependency.** The Tailwind preset (`@artisanpack-ui/css/tailwind`, #24) is optional, generated from tokens and only adds to Tailwind's theme (D-011).
- **Headless (D-012):** `@artisanpack-ui/css/headless` is the bundle without `apui.components`. State lives in markup, never in component CSS, so markup and ARIA are identical in both modes.
- **RTL (D-004):** logical properties only, enforced by stylelint (`npm run lint:css`, D-009). `start`/`end`, never `left`/`right`. Directional icons mirror. Chart plots and Code/Diff content stay LTR.
- **Accessibility:** WCAG 2.2 AA. Text 4.5:1 and control edges and focus 3:1 against every surface in every theme, checked by script, not by eye. Visible focus ring on `:focus-visible`, never removed.
- **Parity (D-003):** every component ships in all three stacks except ImageLibrary, StreamableContent and ThemePreview (Livewire only) and RichTextEditor (different engines).
- **Strings:** every user-facing string is translatable.

## Using the design spec

- `design/css/components.css` is reference CSS: right selectors, data attributes and token use, but one file and with private `--apui-_x` variables. Rebuild each component properly in `@artisanpack-ui/css` with component-tier tokens.
- `.is-hover`, `.is-focus`, `.is-active`, `.is-selected` exist only to force states in previews. Don't ship them.
- Open `design/components/<Name>/preview.html?theme=dark` to compare a build against the spec. `design/screens/` has PNGs of every preview in three themes.
- Glass is a surface (`data-surface="glass"`), not a theme preset (D-006).

## Workflow

- Work one issue at a time, in phase order: #16 → #17 → #18 → #19 → #20 → #21 → #22 → #23 → #24 to #31 → #32 to #37 → pilot #44 to #51 → waves.
- Each component follows its issue's steps and definition of done: spec (already in `design/`), manifest, CSS, Livewire, React, Vue, then the gates (visual regression ×3 stacks, RTL fixture, axe, keyboard and screen-reader checklist, API parity, docs page).
- Branch per issue, small commits with conventional prefixes (`feat:`, `fix:`, `docs:`, `chore:`), PR that closes the issue. CodeRabbit reviews PRs.
- Record any new decision in `contributing/decisions.md` with the next D-number, and update affected issues.
- Don't regenerate `contributing/inventory/*` reports by hand; use `tools/inventory`.
- `docs/` is the public user documentation: the docs site imports it on release. It follows the org [documentation standard](https://github.com/ArtisanPack-UI/.github/blob/main/DOCS_STANDARD.md) (`component-library` archetype), checked by the docs-lint workflow: run `node docs-lint.mjs docs --archetype=component-library` with the org's `scripts/docs-lint.mjs` before pushing docs changes. Every page needs YAML front matter with a `title` (a plain scalar, no quotes: the importer reads it verbatim) and a `menu_order` (standard pages use the standard's fixed values; sections use 40–79; pages inside a section use 10, 20, 30, …), and one H1 matching the title. Every subdirectory needs a same-named landing page beside it (`docs/theming.md` for `docs/theming/`). Link between pages with relative links to the `.md` file (`[Presets](theming/presets.md)`), never wiki-style. Link to component pages with their full docs-site URL, `https://docs.artisanpackui.dev/documentation/design-system/components/<kebab-name>`: the site generates them from the manifest, so they aren't files in `docs/`. Add `redirect_from` with the old slug when you rename or move a page. Internal notes, audits and decision records go in `contributing/`, never `docs/`. `docs/upgrading/*.md` is generated: change `packages/codemods/guides/` or the rules and run `npm run guides`.
