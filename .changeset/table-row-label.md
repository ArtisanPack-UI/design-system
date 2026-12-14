---
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add `rowLabel` to the Table manifest (#141), so React and Vue declare it as API rather than an extra. It names a row for `{row}` in `selectRowLabel` and `expandLabel` ("Select order #1048"); a blank result falls back to the first column, then the key. Livewire doesn't take it yet.

- Manifest props can be `function` (a callback). The parity effect check skips them, in TypeScript and PHP, since their effect depends on other props.
