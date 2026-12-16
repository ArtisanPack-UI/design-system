# FunnelChart

Where people drop off between the steps of a flow (#167, D-065), in a Card with a legend and a table view.

## Anatomy

Root class `.apui-funnel-chart`, `data-layout="rows"` or `"bars"`, with `data-groups` for small multiples. Parts: root, header, title, description, actions, legend, swatch, body; bars: steps, step, column, lost, bar, name, value, conversion; rows: rows, number, name, description, track, continued, dropoff, cell, coverage; groups: groups, group, summary, track, cell; table.

## Props

| Prop | Values | Default |
|---|---|---|
| `steps` | `[{ label, value, description, coverage, coverageLabel, time }]` | — |
| `layout` | rows · bars | rows |
| `groups` | `[{ name, values }]`: small multiples | — |
| `tabular` | boolean: table view (bars) | false |
| `strings` | translatable strings | — |

## Step rows (G48)

A row per step, against step 1: the step's number, name and type; a track with who continued (solid, `--apui-chart-1`) then who dropped off after the step (hatched, `--apui-chart-hatch`), and the empty track is who was lost before it; then the count, conversion from the previous step and from step 1, who dropped off and the median time to the next step, in aligned columns. The drop-off segment is a button at least 24px tall that fires `drop-off-select`, so the app shows where those people went. A coverage marker (an outline info Badge such as "62%") beside a count fires `coverage-select`. Under 36rem the rows stack, and each number keeps its column name.

## Stepped bars (G4)

For compact places with up to four steps, such as a widget: a column per step, the bar against step 1 and a hatched cap above it for those lost since the step before, with the step's name, count and conversion ("40.0% of previous step") under it.

## Small multiples (G51)

The same rows side by side for each value of one dimension (Desktop, Mobile, Tablet), lined up by step, each against its own step 1. Each column header is a button that filters the page (`group-select`), with the group's conversion and entries under it.

## Tokens

--apui-chart-1, --apui-chart-hatch, --apui-surface-sunken (the track), --apui-border-default (the hatch's edge)

## Accessibility

- Rows are a real table; bars have a table view. Every number is text.
- The drop-off is a named button, at least 24px tall; hatching has an edge and a pattern, never colour alone.
- Steps run from the inline start and bars grow from it, so the funnel mirrors in RTL.

## Do

- Use rows for a report, with long step names and every number; bars for four steps or fewer.
- Give `time` already formatted in the reader's locale.

## Don’t

- Don't use bars past four steps: they get too thin.
- Don't make a group header filter by Other: it isn't one value.
