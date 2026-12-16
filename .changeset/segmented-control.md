---
'@artisanpack-ui/tokens': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add SegmentedControl, for choosing one setting from a few options such as Pinned / Daily / None (#152, D-090).

- A `role="radiogroup"` track of native radios: one tab stop, arrow keys that follow the text direction, and a value that submits with a form. Not Tabs, which carry tab and tabpanel semantics.
- `options`, `value`, `label` (and `hideLabel`), `hint`, `error`, `invalid`, `disabled`, `required`, `size` (sm, md, lg on the control heights), `fullWidth`.
- The checked segment is raised with a 3:1 edge. Each segment is at least 24px, and at least 44px in comfortable density. On glass the track is `--apui-surface-glass-inset`.
- `tokens`: `--apui-segmented-control-radius`; `css`: `.apui-segmented-control`; `manifest`: the manifest and examples; `testing`: its fixture.
