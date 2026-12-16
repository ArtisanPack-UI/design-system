---
title: Getting Started
menu_order: 10
---

# Getting Started

You rarely install the design system on its own. Install the component library for your stack and it brings the design system with it:

| You build with | Install | Guide |
|---|---|---|
| Livewire or Blade | `composer require artisanpack-ui/livewire-ui-components` | [Livewire](getting-started/livewire.md) |
| React | `npm install @artisanpack-ui/react @artisanpack-ui/css` | [React](getting-started/react.md) |
| Vue | `npm install @artisanpack-ui/vue @artisanpack-ui/css` | [Vue](getting-started/vue.md) |

Each library renders the same components with the same API, so the [component pages](components.md) cover all three stacks, with a tab per stack.

## The three pieces every app needs

Whatever the stack, a page needs:

1. **The CSS.** `@artisanpack-ui/css` holds the tokens, the presets and every component's styles, in cascade layers. Livewire apps can load a prebuilt copy instead of bundling it.
2. **The behavior engine.** Interactive components (dialogs, menus, comboboxes, tabs and the rest) run on `@artisanpack-ui/behavior`. React and Vue get it as a dependency; Livewire registers it with Alpine.
3. **The theme script** (recommended). A tiny blocking script in `<head>` that applies the visitor's stored theme before the first paint, so a dark-mode visitor never sees a flash of light theme.

## Choosing how to load the CSS

| Setup | Use |
|---|---|
| No Tailwind | `@import '@artisanpack-ui/css';` |
| Tailwind v4 | The layer order line, Tailwind, then the design system. See [With Tailwind](getting-started/tailwind.md) |
| Your own visual styles | `@artisanpack-ui/css/headless`: the same markup, ARIA and behavior with no component styles. See [Headless](theming/headless.md) |
| No build step (Livewire) | The prebuilt assets. See [Without a Bundler](getting-started/without-a-bundler.md) |

## Upgrading from an earlier version?

Livewire UI Components 3.0 and `@artisanpack-ui/react` and `@artisanpack-ui/vue` 2.0 are the first releases built on the design system, and they replace DaisyUI. The [upgrade guides](upgrading.md) walk through the automated upgrade tools and everything they can't do for you.

## Next steps

- [Installation](installation.md): requirements, the CSS, the behavior engine, the theme script and fonts.
- [Foundations](foundations.md): the tokens behind every component.
- [Theming](theming.md): themes, density, presets and your own brand.
- [Components](components.md): every component, with live examples for each stack.
