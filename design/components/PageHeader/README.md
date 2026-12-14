# PageHeader

Title block at the top of a page: breadcrumbs, media, title, description, meta, actions and tabs.

## Anatomy

Root class `.apui-page-header`. Each part carries `data-part`, scoped by `data-scope` so nested components never collide, and each package also exposes it through `classes` and slots. Parts: root, breadcrumbs, row, meta, media, title, description, actions, tabs.

The media (an avatar, logo or icon tile) sits before the title, on the title's line, for a page about one thing: a customer, a product, an order or a project. The meta, title and description line up after it. In the markup it comes between the meta and the title.

## Props

| Prop | Values | Default |
|---|---|---|
| `title` | string | — |
| `description` | string | — |
| `meta` | slot | — |
| `media` | slot | — |
| `actions` | slot | — |
| `tabs` | slot | — |

Livewire, React and Vue packages expose the same props; each maps to a `data-*` attribute, so `bundle.css` styles all three.

## Tokens

heading-xl, --apui-text-muted, measure, --apui-space-2, --apui-space-3 (media to title), --apui-control-height-md (a bare image in the media)

## Accessibility

- Title is the page’s h1.
- The media never replaces the title. It's decorative when it repeats the title (an Avatar without a name, an image with empty alt); name it only when it adds something the title doesn't say.

## Do

- Keep the primary action at the inline end.
- Pair the media with meta: the thing's status, owner and dates above the title, a default-size (md) Avatar before it.
- Use a circle Avatar for a person, a square Avatar or logo for a company or product, and a square Avatar with an icon for a project or order.

## Don’t

- Don’t put more than three actions; overflow into a menu.
- Don’t use the media on overview pages (Dashboard, Settings): it's for pages about one thing.
