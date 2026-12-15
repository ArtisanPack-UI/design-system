# ConditionBuilder

Rows of property, operator and value with add and remove, limited to the properties a registry marks as filterable: an event goal that counts `signup_completed` only when `plan is pro`. Goal types and funnel steps use it.

## Anatomy

Root `.apui-condition-builder`: a fieldset with `data-size` (sm, md) and `data-disabled`. Each part carries `data-part`, scoped by `data-scope="condition-builder"`, and each package also exposes it through `classes`.

| Part | What it is |
|---|---|
| legend | The label, "Conditions (optional)" |
| list | The rows |
| row | One condition: `role=group` named "Condition 2", with `data-id`. A grid of property, operator, value and remove |
| property · operator · value | Each a field holding a Select, Combobox or Input (the stacks' own components) |
| fieldLabel | Property, Condition or Value: visible on the first row only |
| rowError | The row's messages, under it |
| remove | A ghost, neutral, small icon-only Button |
| add | A ghost, primary, small Button with a plus: "Add condition" |
| limit | "Up to 5 conditions.", in place of Add at `max` |
| hint · error | A line under the rows; the builder's own message |

## Props

| Prop | Values | Default |
|---|---|---|
| `value` | rows: `{ id, property, operator, value }` | [] |
| `properties` | the registry: `{ key, label, type, operators, operatorLabels, values, group, filterable, package }` | — |
| `min` | number | 0 |
| `max` | number | — |
| `label` · `hint` · `error` | string | Conditions · — · — |
| `errors` | `{ [id]: { property?, operator?, value? } }` | — |
| `size` | sm · md | sm |
| `disabled` | boolean | false |
| `name` | string — submits `name[0][property]`, … | — |
| `announce` | boolean | true |
| `strings` | the built-in text (`CONDITION_STRINGS`) | — |

## Types and controls

| Type | Operators | Value control |
|---|---|---|
| text | is, is not, contains, does not contain, starts with | Input |
| url | as text | Input, left to right |
| number | equals, does not equal, is greater than, is at least, is less than, is at most | Input, number |
| enum | is, is not | Select (a Combobox over 12 values) |
| boolean | is | Select: Yes, No |

A property may list its own `operators` (with `operatorLabels`). Properties marked `filterable: false` are never offered. Changing a row's property keeps its operator only if the new property takes it, and its value only if the type is the same and an enum still lists it. `data/conditions` in `@artisanpack-ui/behavior` holds every rule, so the stacks agree.

## Layout

Rows are a grid: property, operator, value (the widest) and remove. The field labels show on the first row only, as column headers; later rows keep them for screen readers. Under 36rem of the builder's own width (a container query) the fields stack in each row, every row shows its labels, and an edge separates the rows. In RTL the grid mirrors; URLs and paths in values stay left to right.

## States

| State | Look |
|---|---|
| resting | Rows, Add and the hint |
| min reached | Remove is hidden |
| max reached | The limit text in place of Add |
| invalid | The control's error edge, the message under its row with an icon |
| disabled | Every control disabled; the legend and labels in the disabled text |

## Accessibility

- A fieldset with a legend, described by the hint and error. Each row is a group named "Condition N"; each control keeps its label on every row.
- Remove is named with the row and its condition: "Remove condition 2: Plan is Pro".
- After Add, focus moves to the new row's property. After a removal, to the next row's first control, else to Add, or to the previous row while Add is hidden or disabled. Focus never drops to the page.
- Adds and removals are announced once through the page's Announcer ("Condition added.", "Condition removed."), never on load.
- Errors are text with an icon, linked with `aria-describedby`, and mark their control `aria-invalid`: never color alone.
- Text keeps 4.5:1 in every theme; in forced colors the messages are CanvasText.

## Security

Conditions come from a browser. The server runs `sanitizeConditions` with its own `max` and `maxLength`, then `validateConditions` (and their PHP ports), and rejects the request when anything is reported; it checks each property and operator against the registry, maps properties to columns or JSON paths through the registry, and never uses a key or a value as SQL or a column name. Values are always rendered as text.

## Do

- Offer only properties the registry indexes, and say so in the hint.
- Set `max` where the query cost grows with each condition.

## Don’t

- Don't use it for the report's filters: that's GlobalBar's Add filter.
- Don't nest groups (any of / all of) here; every condition must hold.
