---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add FilterChip, a compact pill for filter bars over tables, boards and lists (#154, D-061).

- Names a filter and shows its value ("Label: Bug, Docs +2"); the values past `maxValues` (2) are counted, and read as "and 2 more". Active whenever there's a value, or as `active` says.
- Opens a Popover panel, labelled by the chip's label, holding the control that sets the filter (CheckboxGroup, RadioGroup, Combobox). The trigger has `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`.
- An active chip has a clear button beside the trigger, named "Clear Label filter"; clearing moves focus back to the trigger. `clearable` turns it off.
- md (36px) and sm (28px), and at least 44px in comfortable density. On glass a resting chip has an opaque fill, so its text and edge hold over any picture.
- `behavior`: `filterChipSummary`, `filterChipClearLabel` and the other helpers in `widgets/filter-chip`, the `apuiFilterChip` Alpine component and `useFilterChip` for React and Vue.
- `css`: `.apui-filter-chip`.
- `manifest`: the FilterChip manifest and examples, and the Badge guidance points to it; `testing`: its fixture.
