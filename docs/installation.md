---
title: Installation
menu_order: 20
meta_description: Requirements and setup for the design system in Livewire, React and Vue apps, the CSS, the behavior engine, the theme script and fonts.
---

# Installation

You install the design system through the component library for your stack. This page lists what each stack needs and the pieces every page loads. The [getting started guides](getting-started.md) walk through each stack step by step.

## Requirements

| Stack | Package | Requires |
|---|---|---|
| Livewire and Blade | `artisanpack-ui/livewire-ui-components` 3.0 | PHP 8.2 or later, Laravel 12 or 13, Livewire 3.6 or later or Livewire 4 |
| React | `@artisanpack-ui/react` 2.0 | React 18 or 19 and a bundler |
| Vue | `@artisanpack-ui/vue` 2.0 | Vue 3.5 or later and a bundler |

Tailwind is optional. Apps that use it need Tailwind v4. React and Vue apps need a bundler, because the components are ES modules. Livewire apps can skip the build step and load prebuilt assets.

## Install the component library

### Livewire and Blade

```bash
composer require artisanpack-ui/livewire-ui-components
php artisan livewire-ui-components:install
```

The installer asks whether to load the CSS and JavaScript through your Vite bundle or as prebuilt files in `public/`. Pass `--assets=bundler` or `--assets=prebuilt` to skip the question, and `--tailwind` to set up Tailwind v4 too. See [Getting started with Livewire](getting-started/livewire.md).

### React

```bash
npm install @artisanpack-ui/react @artisanpack-ui/css
```

The behavior engine and its React adapter come as dependencies. See [Getting started with React](getting-started/react.md).

### Vue

```bash
npm install @artisanpack-ui/vue @artisanpack-ui/css
```

The behavior engine and its Vue adapter come as dependencies. See [Getting started with Vue](getting-started/vue.md).

## Load the CSS

`@artisanpack-ui/css` holds the tokens, the presets and every component's styles. Load it once per page:

| Setup | Load |
|---|---|
| No Tailwind | `@import '@artisanpack-ui/css';` in your stylesheet, or `import '@artisanpack-ui/css';` in your app's entry |
| Tailwind v4 | `@layer theme, base, apui, components, utilities;`, then Tailwind, then the design system. See [With Tailwind](getting-started/tailwind.md) |
| Your own visual styles | `@artisanpack-ui/css/headless`. See [Headless](theming/headless.md) |
| Livewire without a bundler | `@artisanpackStyles` in `<head>`. See [Without a Bundler](getting-started/without-a-bundler.md) |

## Register the behavior engine

Interactive components (dialogs, menus, comboboxes, tabs and the rest) run on `@artisanpack-ui/behavior`.

- **React and Vue:** nothing to do. The libraries depend on it.
- **Livewire with Vite:** install `@artisanpack-ui/behavior` and register its Alpine plugin on `alpine:init`. The installer writes this for you:

  ```js
  // resources/js/app.js
  import apuiBehavior from '@artisanpack-ui/behavior/alpine';

  document.addEventListener('alpine:init', () => window.Alpine.plugin(apuiBehavior));
  ```

- **Livewire without a bundler:** add `@artisanpackScripts` before `@livewireScripts`.

## Add the theme script

A small blocking script in `<head>` applies the visitor's stored theme before the first paint, so a dark-mode visitor never sees a flash of the light theme. Put it first in `<head>`, before any stylesheet:

| Stack | Add |
|---|---|
| Livewire and Blade | `@apuiThemeScript` |
| React | `<ThemeScript />` from `@artisanpack-ui/react` |
| Vue | `<ThemeScript />` from `@artisanpack-ui/vue`, or `useHead({ script: [{ innerHTML: themeScript(), tagPriority: 'critical' }] })` in Nuxt |
| Static `index.html` | Inline the output of `themeScript()` from `@artisanpack-ui/behavior` |

See [Themes](theming/themes.md).

## Load the fonts

The design system's CSS doesn't load font files. The default type uses Geist and Geist Mono, and the Ledger and Harbor presets bring their own faces. Without them, text falls back to the system font. See [Typography](foundations/typography.md) for the Google Fonts link and how to use your own fonts.

## Next steps

- [Components](components.md): every component, with live examples for each stack.
- [Theming](theming.md): themes, density, presets and your own brand.
- [Packages](packages.md): what each design system package holds and who installs it.
