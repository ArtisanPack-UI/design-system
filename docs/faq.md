---
title: FAQ
menu_order: 95
meta_description: Short answers about Tailwind, DaisyUI, mixing stacks, theming, translations and the design system's package versions.
---

# FAQ

## Do I install the design system on its own?

Rarely. Install the component library for your stack (Livewire UI Components, `@artisanpack-ui/react` or `@artisanpack-ui/vue`) plus `@artisanpack-ui/css`, and the rest comes as dependencies. Install the other packages directly only to read tokens in code, build tooling or run the quality gates. See [Packages](packages.md).

## Do I need Tailwind?

No. Every component is styled by the design system's own CSS. If your app uses Tailwind v4, keep it and put the design system between Tailwind's `base` and `components` layers. See [With Tailwind](getting-started/tailwind.md).

## Does it still use DaisyUI?

No. Livewire UI Components 3.0 and the React and Vue 2.0 libraries replace DaisyUI with the design system's tokens and CSS. Remove the DaisyUI plugin from your stylesheet. The [upgrade guides](upgrading.md) map every DaisyUI class and theme variable to its replacement.

## Can I mix Livewire, React and Vue in one app?

Yes. The three libraries render the same markup from the same CSS, with the same props, parts and keyboard behavior, so a page built in one stack looks and behaves like a page built in another. Load `@artisanpack-ui/css` once for the whole page.

## How do I switch themes, density or presets?

With attributes on `<html>` or any element: `data-theme` (`light`, `dark` or `high-contrast`), `data-density` (`compact` or `comfortable`, or leave it off for the default) and `data-preset` (`ledger` or `harbor`). An attribute on an element applies to everything inside it. See [Themes](theming/themes.md), [Spacing and Density](foundations/spacing-and-density.md) and [Presets](theming/presets.md).

## How do I match the components to my brand?

Generate a brand preset from your colors and fonts. The generator refuses colors that would break the contrast checks. For smaller changes, override tokens in your own CSS. See [Brand Presets](theming/brand-presets.md) and [Customizing Tokens](theming/customizing-tokens.md).

## How do I override a component's styles?

Write a plain CSS rule. All of the design system's CSS sits in cascade layers, and CSS outside a layer beats every layered rule, so you never need `!important` or a more specific selector. See [Cascade Layers](styling/cascade-layers.md).

## Can I bring my own visual design?

Yes. Load `@artisanpack-ui/css/headless` instead of the full stylesheet. It keeps the markup, ARIA, keyboard behavior and tokens, and leaves out the component styles. See [Headless](theming/headless.md).

## Which icons can I use?

The components draw from a shared registry that ships a subset of Lucide. Register your own shapes in each stack's registry. In Livewire, names outside the registry fall back to Blade Icons, so 2.x icon names keep working. See [Icons](foundations/icons.md).

## How do I translate the text the components render?

The text the components add on their own, such as close buttons, "No results" and screen-reader announcements, comes from props ending in `Label`, such as `closeLabel`, or from a component's `labels` or `strings` option. Pass your own text through them. The behavior package ships catalogues for nine languages that fill them in for you: see [Translations](behavior/helpers.md#translations) and [Accessibility](accessibility.md).

## Does it support right-to-left languages?

Yes. Layouts, placement and directional icons mirror under `dir="rtl"`, and arrow keys follow the text direction. See [Right-to-Left](styling/right-to-left.md).

## Why does `@artisanpack-ui/tokens` start at 2.0?

Its 1.x line shipped with the React and Vue 1.x libraries and is frozen. The design system's release of it is 2.0. See [Packages](packages.md#versions).

## Where are the component pages?

The docs site builds one page per component from the component manifest, with a Blade, React and Vue tab, live examples and every prop, part, slot and event. [Components](components.md) lists them all.
