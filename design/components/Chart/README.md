# Chart

A plot inside a Card: header, legend, plot and tooltip, using the chart tokens.

## Anatomy

Root class `.apui-chart`. Each part carries `data-part`, scoped by `data-scope` so nested components never collide, and each package also exposes it through `classes` and slots. Parts: root, header, legend, swatch, plot, grid, axis, tooltip.

The analytics additions (#164 to #168, D-064) add: comparison (the dashed previous period), tail and hatch (processing data), gap, processing and range bands, annotationLine and annotation (numbered markers), expected and anomaly with its ring (unusual days), rows, row, rowLabel and track (horizontal bars), and scale with scaleStep (the heatmap's legend).

Patterns, direct labels and interactive marks (#170, D-069) add pattern (in the defs) and patternFill (over a mark or area), and directLabel. A bar chart's threshold and band (#169, D-070) add threshold, thresholdLabel and band.

## Props

| Prop | Values | Default |
|---|---|---|
| `type` | bar · line · area · donut · heatmap | — |
| `series` | assigned --apui-chart-1…6 in fixed order; one may be `{ comparison: true }` | — |
| `showTable` | boolean: data table view | false |
| `orientation` | vertical · horizontal (bars) | vertical |
| `limit` | horizontal bars: rows past it become Other | — |
| `annotations` | markers and ranges on the category axis | — |
| `gaps` · `processing` | missing and unfinished data, hatched | — |
| `anomalies` · `expected` | unusual days over their usual range | — |
| `patterns` | boolean: patterns on series 2–6 of bars, areas and slices | false |
| `directLabels` | boolean: name and value at each series' last point, or each bar's value | false |
| `dimension` · `selected` | click to filter: marks are buttons firing `mark-select` | — |
| `threshold` | bars: `{ at, label, below, above }` | — |
| `band` | bars: `{ start, end, label }`, outlined | — |
| `strings` | translatable strings | — |

Livewire, React and Vue packages expose the same props; each maps to a `data-*` attribute, so `bundle.css` styles all three.

## Comparison (G1)

The previous period is a second series marked `comparison`: a dashed 1.5px line in `--apui-chart-comparison` with no area (a dashed outline on bars), hollow dots, and a dashed legend key. It lines up with this period by day offset, not by calendar date, and names its own dates in the tooltip, which reads as rows: this period, the previous period and a Change row (a signed percentage, New when the previous value is 0, — when either is missing).

## Annotations and unusual days (G2, G78)

Markers sit in one row above the plot, numbered in date order, with a dashed line to the axis; a range shades the plot. Each marker has a 24-unit target; markers closer than 24 units cluster into one badge with a count. Each marker is a button: hover or focus shows its title, and a click, Enter or Space fires `annotation-select`, so the app opens its details Popover. Adding an annotation is the app's form (DatePicker, Select, Input) in the header's actions. Data gaps are hatched and break the line with no zero drawn; the still-processing tail is dotted over a hatched band.

An unusual day is a warning diamond with "!" above the day and a ring on its point, over the shaded usual range: a shape and a glyph, distinct from the numbered circles. It is a button named by its value and usual range, and fires `anomaly-select` to open a panel under the chart.

## Horizontal bars (G3)

Ranked rows: the category at the inline start, the bar growing from it, the value at the end. They aren't a time axis, so they mirror in RTL. Past `limit`, the rest are summed into an Other row, grey (`--apui-chart-other`), always last and never a filter. A comparison draws a dashed outline in the same track.

## Heatmap (G5)

A row per series (weekdays) and a column per label (hours), each cell one of five equal steps of `--apui-chart-sequential-1…5` with a Fewer to More scale. One cell is in the tab order; the arrow keys, Home and End move between cells and open their tooltips. The table view lists every value.

## Patterns and direct labels (G8)

With `patterns`, series 2 to 6 of bars, areas and donut slices carry a pattern over their colour, in the palette order: diagonal (135°), dots, horizontal lines, diagonal (45°), vertical lines. Series 1 stays solid. The ink is `--apui-chart-pattern` (the surface's tone) over bars and slices, and the series colour over pale areas; the legend keys repeat the pattern. `directLabels` names each line or area at its last point, moved apart so labels never overlap, and puts each bar's value above it.

## Interactive marks (G9)

`dimension` ("Browser") makes bars, slices and horizontal rows buttons, named by category, value and "Press Enter to filter by Browser." A click, Enter or Space fires `mark-select` with the dimension and value, and the app adds the filter chip; `selected` presses the categories already filtered. One mark is in the tab order and the arrow keys, Home and End move it. Days on a time axis are not dimension values, so line and area charts never filter, and the Other row is never a filter.

## Histogram with a threshold (G62)

Bars by score bucket: `threshold` draws a labelled line at the start of its bucket and colours the bars from it on as series 2 (patterned with `patterns`); `below` and `above` name the sides in the legend and in each bar's name. `band` outlines a run of buckets in the warning border, such as the borderline scores. The plot and axis stay left to right; the label sits after the line in the reading direction, so it moves to the line's other side in RTL.

## Tokens

--apui-chart-1…6, --apui-chart-grid, --apui-chart-axis, --apui-chart-comparison, --apui-chart-other, --apui-chart-hatch, --apui-chart-sequential-1…5, --apui-chart-diverging-1…5, --apui-chart-pattern, --apui-color-warning-border (band), --apui-surface-overlay (tooltip)

## Accessibility

- Every chart has a title, a legend for 2+ series, and a table view.
- Tooltips open on hover and on keyboard focus of each mark.
- Light-mode --apui-chart-2, -4 and -6 sit under 3:1, so values are always reachable as labels or in the table.
- The comparison is dashed and keyed by its line style; unusual days are a shape and a glyph; hatching has an edge. Nothing is told by colour alone.
- Annotation and unusual-day markers are buttons in the tab order; a heatmap has one tab stop.
- With patterns, series differ by pattern as well as colour, in forced colours too. A threshold's side is in each bar's name.
- Filtering marks are buttons with `aria-pressed`, one tab stop, and the dimension in their names.

## Do

- Assign series colors in order and keep them stable when filters change.
- Label one point (the max, the latest) rather than every point.
- Line the comparison up by day offset, and name both ranges in the legend.
- Pass ranked categories largest first, and let Other collect the rest.
- Turn `patterns` on whenever more than one filled series shows.
- Give a chart a `dimension` only when its categories are values the page can filter by.

## Don’t

- No dual axes.
- Don’t reuse status colors for series.
- No donut past 5 segments: use horizontal bars with Other.
- Don't mirror a time axis in RTL; horizontal bars and funnels mirror because they rank, not plot time.
- Don't make a day on a time axis a filter.
