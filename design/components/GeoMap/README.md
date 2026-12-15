# GeoMap

Where the numbers are (#171, D-071): a tile map of countries or regions on the sequential ramp, in a Card, beside the Table that stays primary.

## Anatomy

Root class `.apui-geo-map`, with `data-state` (unknown, unavailable) and `data-dimension`. Parts: root, header, title, description, actions, body, grid, tile, message, tooltip, scale, scaleStep, table.

## Props

| Prop | Values | Default |
|---|---|---|
| `data` | `[{ code, value, label }]`: ISO 3166-1 alpha-2 or ISO 3166-2 codes | — |
| `layout` | auto · world · us · rank | auto |
| `tiles` | `[{ code, row, column, label }]`: the app's own layout | — |
| `title` | string | — |
| `dimension` | string: tiles become filter buttons | — |
| `selected` | codes already filtered | — |
| `state` | ready · unknown · unavailable | ready |
| `locale` | string, for country names | the app's |
| `tabular` | boolean: table view | false |
| `prefix`, `suffix`, `notation` | as Chart | — |
| `strings` | translatable strings | — |

## Tiles (G6)

Every country is one equal tile, roughly where it is: small countries are as visible as large ones, and no map data or projection is needed. A tile with a value is one of five equal steps of `--apui-chart-sequential-1…5` between the smallest and largest value, as the heatmap does, and shows its code in the step's foreground. A tile without a value is the sunken surface, never zero. The scale under the map reads Fewer to More.

Layouts: `world` (every UN member state and common territories), `us` (the 50 states and DC), the app's `tiles` for other regions, or `rank`, the data largest first in a square-ish grid. `auto` picks `us` for US states, `world` for countries and `rank` for anything else. Names come from `Intl.DisplayNames` in the reader's locale (PHP's `Locale::getDisplayRegion` in Livewire); a region takes its name from the data or the layout.

## Click to filter (G9)

With `dimension`, each tile with a value is a button named "{name}: {value}. Press Enter to filter by {dimension}." that fires `tile-select` with `{ dimension, code, value, index }`. `selected` presses filtered tiles (a ring and a strong edge). Only one tile is in the tab order: the arrow keys move to the nearest tile with a value in that direction, Home and End to the first and last in reading order. Hovering or focusing a tile shows its name and value.

## No location data, region not available (G28)

`state="unknown"` greys the map and says "No location data"; the app's table shows one Unknown row, so totals still add up. `state="unavailable"` greys it and says "Region not available", for sources that only give countries; the Region tab stays, so the layout doesn't change between sites, and each table row reads "Region not available".

## Tokens

--apui-chart-sequential-1…5 and their -foreground, --apui-surface-sunken (no value), --apui-surface-overlay (tooltip), --apui-border-muted, --apui-text-default, --apui-text-muted, --apui-focus-ring-color

## Accessibility

- The map pictures the numbers; the Table beside it (or `tabular`) lists every value. Colour and position are never the only way to read one.
- Without a dimension the grid is one image, "{title}, tile map". With one, the tiles are named buttons with one tab stop.
- A tile's code keeps 4.5:1 on its fill; the strongest step is 3:1 against the surface. Focus and pressed tiles have a ring; under forced colors the steps keep their order as a mix of CanvasText into Canvas, with each code in CanvasText or Canvas so it stays readable.
- The grid never mirrors in RTL: a map isn't a reading order, so the arrows follow its compass. The header, scale and messages mirror.

## Do

- Keep the Table primary and put the map beside it.
- Use `dimension` where a country filters the page, as everywhere else in the report.

## Don’t

- Don't show a grey map without its message.
- Don't use the map for exact values: that's the table's job.
