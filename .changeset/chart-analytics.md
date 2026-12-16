---
'@artisanpack-ui/tokens': minor
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add the analytics chart set: a comparison series, annotations and unusual days, horizontal bars, the heatmap and FunnelChart (#164 to #168, D-064 to D-066).

- tokens: `--apui-chart-comparison`, `--apui-chart-other`, `--apui-chart-hatch`, a five-step sequential ramp (`--apui-chart-sequential-1…5`) and a five-step diverging ramp (`--apui-chart-diverging-1…5`), in light, dark and high contrast. The greys, the hatch and the strong end of each ramp are contrast pairs at 3:1 on every surface.
- behavior: `chartGeometry` draws a series marked `comparison: true` dashed, lined up by day offset, with tooltip rows and a Change row (`chartChange`); `annotations` (numbered markers, ranges, clusters), `gaps`, a `processing` tail, `anomalies` over an `expected` range; `orientation: 'horizontal'` rows with `limit` and `other`; and `type: 'heatmap'`. It only adds fields when they're used, so existing charts and the shared vectors are unchanged. The chart controller renders tooltip rows, makes markers buttons that dispatch `annotation-select` and `anomaly-select`, and moves a heatmap's one tab stop with the arrow keys. `funnelGeometry` draws FunnelChart's stepped bars, step rows and small multiples. `CHART_STRINGS` and `FUNNEL_CHART_STRINGS` translate both.
- css: the new Chart parts (comparison, hatching, markers, rows that mirror in RTL, heatmap cells and scale) and `.apui-funnel-chart`.
- manifest and testing: Chart's new props, parts and events, the FunnelChart manifest with examples, the generated PHP and fixtures. A manifest prop or part can name the props it needs (`fixture`), and both parity checks render with them.
