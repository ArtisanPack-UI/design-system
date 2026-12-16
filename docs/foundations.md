---
title: Foundations
menu_order: 45
---

# Foundations

Every visual decision in the design system is a token: a named value such as `--apui-color-primary` or `--apui-radius-surface`. Components read tokens and nothing else, so changing a token changes every component that uses it, in every stack.

## Principles

1. **Personality from structure, not color.** Type, spacing, proportion, radius and elevation carry the look, because they survive a rebrand. The default primary is a quiet steel blue and the grays are tinted toward it, so swapping the primary makes the whole library feel native to a new brand.
2. **Depth through tone, edges for certainty.** Each surface is one tone step from the one beneath it, and every container has a hairline edge, so a component always reads whatever it sits on. Shadows appear only on things that float.
3. **Round controls, rectangular containers.** Buttons, badges, toggles and pagination are pills. Text entry is gently rounded. Containers and overlays use larger, squarer corners.
4. **Neutral chrome; color for meaning.** Navigation, panels and labels stay neutral. Color goes to status, to category, and to one primary action per view.
5. **One loud thing per view.** Emphasis comes by exception, with the accent color, not by adding variants.
6. **Size and contrast make hierarchy, not weight.** Nothing goes heavier than weight 600.
7. **Flexible by construction.** Everything visual is a token. Only the accessibility guardrails and each component's anatomy are fixed.

## In this section

| Page | Covers |
|---|---|
| [Design Tokens](foundations/design-tokens.md) | How tokens are organized and named, and how to use them in CSS, TypeScript and PHP |
| [Color](foundations/color.md) | Surfaces, text, edges and the eight color roles, in every theme |
| [Typography](foundations/typography.md) | The type scale and font families |
| [Spacing and Density](foundations/spacing-and-density.md) | The spacing scale, control sizes and the three densities |
| [Shape and Elevation](foundations/shape-and-elevation.md) | Radius, shadows, layering and the focus ring |
| [Motion](foundations/motion.md) | Durations, easings and reduced motion |
| [Icons](foundations/icons.md) | The icon set, sizes and right-to-left mirroring |

## What stays fixed

The built-in themes and presets, and any preset the [preset generator](theming/brand-presets.md) writes, keep these guarantees. A token you override by hand isn't checked, so check its contrast yourself:

- A visible focus ring on every interactive element.
- Contrast floors: 4.5:1 for text and 3:1 for control edges and the focus ring, in every theme.
- A minimum target size of 24px.
- Each component's parts, ARIA and keyboard behavior.
