# RestrictedValue

Says that something is hidden from this viewer and what would show it: "Name and email need the 'View user-level data' ability". A lock and one line of text, used once per view. It never carries the hidden value: the server doesn't send what the viewer can't see, and the component has nowhere to put it.

## Anatomy

Root `.apui-restricted-value`: a `span` inline, a `p` as a notice. Each part carries `data-part`, scoped by `data-scope="restricted-value"`, and each package also exposes it through `classes`. Parts: icon (the lock, hidden from screen readers) and text.

```
u_7f3a91c2
( 🔒 Name and email need the "View user-level data" ability )   inline

🔒 Names and emails are hidden. Viewing them needs the           notice
   "View user-level data" ability; a site owner can grant it.
┌───────────────┬──────────┐
│ User key      │ Sessions │                                     the table it applies to:
│ u_7f3a91c2    │        9 │                                     keys only, no placeholder column
```

## Props

| Prop | Values | Default |
|---|---|---|
| `text` | string; the default slot replaces it | Hidden. You don't have access to this. |
| `variant` | inline · notice | inline |
| `classes` | per-part classes | — |

There is no `value`, `title` or tooltip prop, and no slot for the hidden value, on purpose.

## Variants

| Variant | Look | Use |
|---|---|---|
| inline | A pill: `--apui-surface-sunken` fill, dashed `--apui-border-default` edge, full radius, a 12px lock, caption text in `--apui-text-muted` | Under a person's key or name, in a summary, where one value is missing |
| notice | A line: a 16px lock and body-sm muted text, no fill or edge; long text wraps under itself, not under the lock | Above the table or list it applies to |

## Accessibility

- The text says what is hidden and what would show it; the lock is decoration, hidden from screen readers, never the only cue.
- It's plain text: not a control, not a live region, never focusable.
- One per view. A notice above a table covers every row, so a screen reader hears it once, not on every row; there's no column of placeholders and no blurred names.
- It never carries the hidden value in any form: no attribute, title, tooltip or hidden text. The server must leave the value out of the response; this component only says that it did.
- Text keeps 4.5:1 on its fill in light, dark and high contrast. In forced colors the inline pill's edge is CanvasText.
- In RTL the lock stays at the start.

## Do

- Name the ability or role that would show it, and who can grant it.
- Put a notice above the table and show what the viewer may see (keys, counts) in the table itself.

## Don't

- Don't render one per row or per cell.
- Don't blur, mask or truncate the real value: if the viewer may not see it, the server doesn't send it.
- Don't use it for data that is merely missing or loading: that's an empty or loading state.
