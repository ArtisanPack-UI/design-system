---
'@artisanpack-ui/tokens': minor
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add the next analytics report widgets: a histogram threshold, chart patterns, direct labels and click to filter, GeoMap, a number formatter, and Stat sentiment and live values (#169 to #173, D-067 to D-071).

- tokens: `--apui-chart-pattern`, the surface's tone, for series patterns, in light, dark and high contrast.
- behavior: `chartGeometry` gains `patterns` (series 2 to 6 of bars, areas and slices, in the palette order), `directLabels`, `dimension` and `selected` (bars, slices and horizontal rows become buttons with one tab stop), and a bar chart's `threshold` and `band`. Each adds fields only when used, so existing charts and the shared vectors are unchanged. The chart controller moves an interactive chart's tab stop with the arrows, Home and End, and dispatches `mark-select`. `geoMapGeometry`, `GEO_WORLD_TILES`, `GEO_US_TILES` and `attachGeoMap` (Alpine `apuiGeoMap`) draw GeoMap. `formatNumber`, `formatDelta` and `formatShare` format counts, percentages, points, durations, currency, deltas and small samples in the reader's locale, with shared vectors for the PHP port. `attachStatLive` (Alpine `apuiStat`) crossfades a live Stat value without shifting its row.
- css: Chart patterns, direct labels, pressed marks, the threshold and band; `.apui-geo-map`; Stat's `data-sentiment`, New and missing deltas, and live values.
- manifest and testing: Chart's new props, parts and `mark-select`; Stat's and KpiCard's `sentiment`, `deltaState`, `live` and their labels; the GeoMap manifest with examples; the generated PHP and fixtures.
