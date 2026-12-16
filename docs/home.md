---
title: Overview
menu_order: 0
---

# Overview

The ArtisanPack UI design system is the shared foundation under every ArtisanPack UI component library. It defines the design tokens, the CSS, the interaction behavior and the component APIs once, and three stacks build on it:

| Stack | Package | Version |
|---|---|---|
| Livewire and Blade | `artisanpack-ui/livewire-ui-components` | 3.0 |
| React | `@artisanpack-ui/react` | 2.0 |
| Vue | `@artisanpack-ui/vue` | 2.0 |

A Button, a Combobox or a Dialog is the same component in all three: the same props, the same parts, the same keyboard behavior and the same markup, so an app can move between stacks, or mix them, without relearning anything. Tailwind is optional, and nothing depends on DaisyUI.

## Features

- **Design tokens** in W3C DTCG format: every color, size, radius, shadow and duration, built to CSS custom properties, TypeScript and PHP.
- **Themes** (light, dark and high contrast), **density** (compact, default and comfortable) and **presets** (named brand looks), all switched with an attribute on any element.
- **A plain-CSS component layer** in cascade layers, so your own CSS always wins without `!important`. A headless build drops the visuals and keeps the markup and behavior.
- **A behavior engine** built on Zag state machines, with adapters for Alpine (Livewire), React and Vue, so every stack handles focus, keyboard and ARIA the same way.
- **WCAG 2.2 AA** throughout, with right-to-left support built in.

## Requirements

| Stack | Requires |
|---|---|
| Livewire and Blade | PHP 8.2 or later, Laravel 12 or 13, Livewire 3.6 or later or Livewire 4 |
| React | React 18 or 19 |
| Vue | Vue 3.5 or later |

Tailwind is optional. Apps that use it need Tailwind v4.

## Quick install

Install the component library for your stack. It brings the design system with it.

```bash
# Livewire or Blade
composer require artisanpack-ui/livewire-ui-components
php artisan livewire-ui-components:install

# React
npm install @artisanpack-ui/react @artisanpack-ui/css

# Vue
npm install @artisanpack-ui/vue @artisanpack-ui/css
```

## Next steps

- [Getting started](getting-started.md): your first component in Livewire, React or Vue.
- [Installation](installation.md): requirements, loading the CSS and the behavior engine, and the theme script.
- [Components](components.md): every component, with live examples for each stack.
- [Theming](theming.md): themes, density, presets and your own brand.
- [Upgrading](upgrading.md): moving from Livewire UI Components 2.x or React and Vue 1.x.

## Getting help

- **Questions:** [FAQ](faq.md) and [Troubleshooting](troubleshooting.md)
- **Issues:** [GitHub](https://github.com/ArtisanPack-UI/design-system/issues)
- **Source:** [ArtisanPack-UI/design-system](https://github.com/ArtisanPack-UI/design-system)

The design system is MIT licensed.
