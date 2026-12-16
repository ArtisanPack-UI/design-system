---
title: Troubleshooting
menu_order: 99
meta_description: Fixes for unstyled components, a flash of the light theme, dead dialogs and menus in Livewire, Tailwind conflicts, missing fonts and icons.
---

# Troubleshooting

## Components render without styles

**Cause:** The design system's CSS isn't loaded on the page.

**Fix:** Import `@artisanpack-ui/css` once, from your stylesheet or your app's entry. In Livewire without a bundler, publish the assets and add `@artisanpackStyles` to `<head>`. See [Installation](installation.md#load-the-css).

## Dark-mode visitors see a flash of the light theme

**Cause:** The theme script is missing, or it runs after the stylesheet.

**Fix:** Add `@apuiThemeScript` (Livewire), `<ThemeScript />` (React or Vue) or the output of `themeScript()` (a static `index.html`) as the first thing in `<head>`, before any stylesheet. See [Themes](theming/themes.md#applying-the-theme-before-the-first-paint).

## Dialogs, menus and comboboxes don't open in Livewire

**Cause:** The behavior engine isn't registered with Alpine, or it registered after Alpine started.

**Fix:** With Vite, register `@artisanpack-ui/behavior/alpine` as an Alpine plugin on `alpine:init`. If your app starts Alpine itself, call `Alpine.plugin()` before `Alpine.start()`. Without a bundler, put `@artisanpackScripts` before `@livewireScripts`. See [Getting started with Livewire](getting-started/livewire.md).

## Components look wrong after updating Livewire UI Components

**Cause:** The prebuilt assets in `public/` are from the previous version.

**Fix:** Publish them again after every update:

```bash
php artisan vendor:publish --tag=artisanpack-design-system-assets --force
```

## Tailwind restyles the components, or a utility doesn't apply

**Cause:** The cascade layers are in the wrong order, so Tailwind's Preflight reset beats the components or the components beat your utilities.

**Fix:** Declare the layer order before any import in your Tailwind entry stylesheet:

```css
@layer theme, base, apui, components, utilities;
@import 'tailwindcss';
@import '@artisanpack-ui/css';
```

See [With Tailwind](getting-started/tailwind.md).

## Tailwind classes in the component views aren't generated

**Cause:** Tailwind only generates classes it finds in your source files, and it doesn't scan `vendor/`.

**Fix:** Add `@source` lines for the Livewire UI Components views. See [With Tailwind](getting-started/tailwind.md#livewire-let-tailwind-see-the-component-views).

## My CSS doesn't override a component

**Cause:** Your rule is in a cascade layer that comes before the design system's `apui` layer.

**Fix:** Leave the rule outside any layer, or declare your layers so yours comes after `apui`, such as `@layer reset, apui, app;`, before the design system's stylesheet loads. See [Cascade Layers](styling/cascade-layers.md#your-own-layers).

## Text uses the system font instead of Geist

**Cause:** The design system's CSS doesn't load font files.

**Fix:** Load Geist and Geist Mono yourself, from Google Fonts or self-hosted, plus the faces of any preset you use. See [Typography](foundations/typography.md#fonts).

## A Livewire icon name doesn't render

**Cause:** Names without a dot are looked up as Heroicons, so a name like `fa-user` finds nothing.

**Fix:** Use the Blade Icons set's prefix and a dot, such as `fas.user`, or register the icon in the icon registry. See [Icons](foundations/icons.md).

## A themed region has the right text color but the wrong background

**Cause:** `data-theme` on an element resets text color and `color-scheme` for its subtree, but doesn't paint a background.

**Fix:** Put the region on a surface, such as a Card, or give it `background: var(--apui-surface-page)`. See [Themes](theming/themes.md#themed-regions).

## React or Vue components fail to load without a bundler

**Cause:** The React and Vue components are ES modules, and there's no CDN build.

**Fix:** Build the app with a bundler such as Vite. Only Livewire apps can use the prebuilt assets.
