# SettingsSection

One group of settings in a SettingsLayout: a description column (title, an optional "Changed" badge, a line or two about what it does) beside its fields, with the fields dropping below the description when the section is narrow.

## Anatomy

Root `.apui-settings-section`, a `section` named by its title. Each part carries `data-part`, scoped by `data-scope="settings-section"`. Parts: header (title, badge, description) and content.

```
Built-in events [Changed]          ┌ content ───────────────────────┐
On by default. Each can be         │ Scroll depth               (●) │
turned off for this site.          │ Video                      ( ) │
         header                    └────────────────────────────────┘
```

## Props

| Prop | Values | Default |
|---|---|---|
| `title` | content, required | — |
| `description` | content | — |
| `changed` | boolean | false |
| `changedLabel` | string | Changed |
| `headingLevel` | 1 to 6 | 3 |

## Look

| Part | Look |
|---|---|
| root | Flex that wraps, 24px block padding, a muted line above every section but the first |
| header | 12rem to 18rem wide |
| title | body-md, semibold, `--apui-text-default`, the soft info Badge after it |
| description | body-sm, `--apui-text-muted` |
| content | At least 20rem; the fields in a grid, 16px apart |

The columns wrap with no media or container query: when the section is narrower than both, the content drops under the header.

## Accessibility

- The section is named by its title heading (`aria-labelledby`), one level below the page title.
- "Changed" is a word in a Badge, never colour alone.
- The description comes before the fields in reading order; in RTL it's at the right.

## Do

- Keep the description to what the group does and who it affects.
- Put LockedFields for config-fixed values in the group they belong to.

## Don't

- Don't nest sections; use a Fieldset inside the content for sub-groups.
