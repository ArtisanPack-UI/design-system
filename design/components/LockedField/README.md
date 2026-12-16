# LockedField

A setting the app's config file fixes, shown where it would be edited: the label, the value read-only with a lock and a "Set in config" badge, and why it can't be changed here, naming the file and the config key.

## Anatomy

Root `.apui-locked-field`: the field anatomy of Input (label, box, then a line under it). Each part carries `data-part`, scoped by `data-scope="locked-field"`, and each package also exposes it through `classes`. Parts: label, box (icon, control, badge), reason and source (each file or key inside the reason).

```
Tenant resolver                                                   label
┌──────────────────────────────────────────────────────────┐
│ 🔒  Domain                                [</> Set in config] │  icon · control · badge
└──────────────────────────────────────────────────────────┘
Fixed in config/analytics.php (analytics.tenancy.resolver),       reason, with source parts
so it can't be changed here.
```

## Props

| Prop | Values | Default |
|---|---|---|
| `label` | text, required | — |
| `value` | string, required: the value as people read it | — |
| `source` | config key, such as `analytics.tenancy.resolver` | — |
| `file` | file, such as `config/analytics.php` | — |
| `reason` | content; replaces the built reason | — |
| `badge` | boolean | true |
| `size` | sm · md | md |
| `badgeLabel` | string | Set in config |
| `reasonLabel` | string with `{source}` | Fixed by {source}, so it can't be changed here. |
| `reasonWithFileLabel` | string with `{file}` and `{source}` | Fixed in {file} ({source}), so it can't be changed here. |

The reason is one translatable sentence with placeholders, so a translation can reorder them. `lockedFieldReason` (`@artisanpack-ui/behavior`) splits it into text and code segments for every stack; each segment is text, never HTML.

## Look

| Part | Look |
|---|---|
| box | Input's height (sm or md) and radius, on `--apui-surface-sunken` with a `--apui-border-muted` edge. No hover change and a default cursor, so it never looks editable. |
| icon | A 16px lock in `--apui-text-muted` at the start |
| control | The value in `--apui-text-default`, medium weight; a long value ends with an ellipsis |
| badge | Caption text in `--apui-text-muted` with a `--apui-border-default` edge and a 12px code icon |
| reason | Caption text in `--apui-text-muted` |
| source | Code: the mono face at code-sm, `--apui-text-default` on a sunken tint, `dir="ltr"` and isolated |

## Accessibility

- The value is a native input with `readonly`, never `disabled`: it's focusable, keeps 4.5:1, and is read as read-only with its label.
- The control is described by the badge and the reason (`aria-describedby`), so a screen reader hears that the config fixes it and where.
- The lock and the badge's icon are hidden; the badge's words carry the meaning.
- Keyboard focus shows the focus ring around the box.
- The file and key stay left to right inside an RTL sentence.
- The input has no `name`, so a form never submits it. The lock is presentation only: the server must still refuse a change to a setting the config fixes.
- Text keeps 4.5:1 in light, dark and high contrast. In forced colors the box keeps a dashed GrayText edge.

## Do

- Show the value the config sets, in the words the setting would use ("Domain", "13 months").
- Name the key, and the file when there's more than one config file.
- Use a custom `reason` for a value fixed by something other than config ("Analytics always honors Global Privacy Control").

## Don't

- Don't disable a normal control instead: a disabled control can't be focused, is skipped by screen readers' form modes, and doesn't say why.
- Don't use it for a value the user lacks the permission to change: that's an authorization message, not config.
