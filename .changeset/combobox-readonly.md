---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/codemods': minor
---

Combobox gets a read-only state (#120). The manifest adds `readonly`: the value shows, but it can't be typed in, chosen, removed or cleared, and unlike `disabled` it stays focusable and is submitted. The combobox widget hides the clear button while read-only in every stack, the CSS makes the chevron inert, and the Livewire upgrade guide notes that 2.x `readonly` on `choices`, `choices-offline` and `tags` now carries over.
