---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/manifest': minor
---

Chart thins the x-axis labels on long category axes (#188, D-087). `chartGeometry` keeps every nth label once they would overlap, always with the first and last, skipping a kept label that's too close to the last. The new `labelEvery` option sets n (7 for weekly labels on a daily axis). Marks, tooltips and the table keep every category; without `labelEvery`, charts whose labels fit are unchanged. Adds `chartLabelSpacing`, `CHART_LABEL_CHAR_WIDTH` and `CHART_LABEL_GAP`, `labelEvery` in the Chart manifest, and long-axis shared vectors for Livewire's port.
