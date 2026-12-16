/**
 * The WCAG 2.2 AA pairs every theme, preset and generated brand preset must
 * pass (#20, #23, #27). Text pairs need 4.5:1; control edges, focus rings and
 * non-text marks need 3:1 (WCAG 1.4.3 and 1.4.11). Glass text is checked over
 * black, white, red and blue backdrops (D-005), and every glass level over six
 * photo spots under the backdrop scrim (#145).
 */
import { AXES } from './config.mjs';
import { contrast, over, toRgba } from './contrast.mjs';
import { resolveValue } from './model.mjs';

export const THEMES = AXES.theme.modes;

export const SURFACES = [
  'surface.sunken',
  'surface.page',
  'surface.default',
  'surface.raised',
  'surface.overlay',
];

export const COLORS = [
  'primary',
  'secondary',
  'accent',
  'neutral',
  'success',
  'warning',
  'error',
  'info',
];

export const SYNTAX = ['keyword', 'string', 'number', 'function', 'property', 'comment'];

/** Chart tokens that must reach 3:1 on every surface. */
export const CHART_MARKS = [
  'comparison',
  'other',
  'hatch',
  'sequential.5',
  'diverging.1',
  'diverging.5',
];

export const BACKDROPS = {
  black: [0, 0, 0, 1],
  white: [1, 1, 1, 1],
  red: [1, 0, 0, 1],
  blue: [0, 0, 1, 1],
};

/**
 * `[foreground, background, minimum ratio]` for every opaque pair.
 *
 * @returns {[string, string, number][]}
 */
export function contrastPairs() {
  const list = [];
  for (const surface of SURFACES) {
    list.push(['text.default', surface, 4.5], ['text.muted', surface, 4.5]);
    list.push(['border.default', surface, 3], ['focus-ring.color', surface, 3]);
    for (const color of COLORS) {
      list.push([`color.${color}-text`, surface, 4.5], [`color.${color}-border`, surface, 3]);
    }
  }
  list.push(['text.inverse', 'surface.inverse', 4.5]);
  list.push(['text.default', 'selected.bg', 4.5]);
  for (const color of COLORS) {
    list.push([`color.${color}-foreground`, `color.${color}`, 4.5]);
    list.push([`color.${color}-soft-foreground`, `color.${color}-soft`, 4.5]);
  }
  for (const token of SYNTAX) list.push([`syntax.${token}`, 'surface.sunken', 4.5]);
  // Chart marks that carry meaning on their own (WCAG 1.4.11): the comparison
  // line, the Other bar, hatching, and the strong end of each ramp.
  for (const surface of SURFACES) {
    for (const token of CHART_MARKS) list.push([`chart.${token}`, surface, 3]);
  }
  // Text on each step of the sequential ramp, such as a GeoMap tile's code (D-071).
  for (let step = 1; step <= 5; step += 1) {
    list.push([`chart.sequential.${step}-foreground`, `chart.sequential.${step}`, 4.5]);
  }
  return list;
}

/**
 * `[foreground, minimum ratio]` for text on `surface.glass`, checked over every backdrop.
 *
 * @type {[string, number][]}
 */
export const GLASS_PAIRS = [
  ['text.default', 4.5],
  ['text.muted-glass', 4.5],
];

const rgba = (model, path, theme) => toRgba(resolveValue(model, path, { theme }));

/** The brightest and most saturated spots a photo puts behind glass (#145). */
export const SPOTS = {
  white: [1, 1, 1, 1],
  black: [0, 0, 0, 1],
  yellow: [1, 1, 0, 1],
  cyan: [0, 1, 1, 1],
  red: [1, 0, 0, 1],
  green: [0, 1, 0, 1],
};

/** The glass levels, from the most see-through (chrome) to overlays (#145). */
export const GLASS_LEVELS = ['surface.glass-subtle', 'surface.glass', 'surface.glass-strong'];

/** Chart marks besides the series that the glass rule swaps for a -glass step. */
export const GLASS_CHART_MARKS = ['other', 'hatch'];

/** Status and accent roles, which step up again on the subtle level. */
export const GLASS_SUBTLE_ROLES = ['accent', 'success', 'warning', 'error', 'info'];

/**
 * `[foreground, minimum ratio, on inset]` for one glass level: the tokens the
 * glass rule swaps in. With `on inset` the pair is measured on
 * `surface.glass-inset` laid over the level, as in an input or a track.
 *
 * @returns {[string, number, boolean][]}
 */
export function glassLevelPairs(level) {
  const list = [
    ['text.default', 4.5, false],
    ['text.muted-glass', 4.5, false],
    ['border.default-glass', 3, false],
    ['focus-ring.color', 3, false],
    ['text.default', 4.5, true],
    ['text.muted-glass', 4.5, true],
    ['border.default-glass', 3, true],
    ['focus-ring.color', 3, true],
  ];
  for (const color of COLORS) {
    const subtle = level === 'surface.glass-subtle' && GLASS_SUBTLE_ROLES.includes(color);
    list.push([`color.${color}-text-glass${subtle ? '-subtle' : ''}`, 4.5, false]);
  }
  for (let series = 1; series <= 6; series += 1) list.push([`chart.${series}-glass`, 3, false]);
  // The other chart marks: the glass rule swaps Other and the hatching, which
  // need a step up; the rest hold as they are.
  for (const token of CHART_MARKS) {
    const swapped = GLASS_CHART_MARKS.includes(token);
    list.push([`chart.${token}${swapped ? '-glass' : ''}`, 3, false]);
  }
  return list;
}

/**
 * Contrast of `fg` on a glass level laid over `spot` under the backdrop scrim,
 * and on the inset over that level when `inset` is set.
 */
export function glassRatio(model, fg, level, theme, spot, inset = false) {
  let background = over(rgba(model, 'backdrop-scrim', theme), spot);
  background = over(rgba(model, level, theme), background);
  if (inset) background = over(rgba(model, 'surface.glass-inset', theme), background);
  return contrast(over(rgba(model, fg, theme), background), background);
}

/** Contrast of `fg` on `bg`, compositing translucent colors over what sits below them. */
export function ratio(model, fg, bg, theme, backdrop = BACKDROPS.white) {
  const background = over(rgba(model, bg, theme), backdrop);
  return contrast(over(rgba(model, fg, theme), background), background);
}

/**
 * Every failing pair in every theme. An empty list means the model passes.
 *
 * @returns {{ theme: string, fg: string, bg: string, backdrop?: string, ratio: number, min: number }[]}
 */
export function checkContrast(model) {
  const failures = [];
  for (const theme of THEMES) {
    for (const [fg, bg, min] of contrastPairs()) {
      const value = ratio(model, fg, bg, theme);
      if (value < min) failures.push({ theme, fg, bg, ratio: value, min });
    }
    for (const [name, backdrop] of Object.entries(BACKDROPS)) {
      for (const [fg, min] of GLASS_PAIRS) {
        const value = ratio(model, fg, 'surface.glass', theme, backdrop);
        if (value < min)
          failures.push({ theme, fg, bg: 'surface.glass', backdrop: name, ratio: value, min });
      }
    }
    for (const level of GLASS_LEVELS) {
      for (const [fg, min, inset] of glassLevelPairs(level)) {
        for (const [name, spot] of Object.entries(SPOTS)) {
          const value = glassRatio(model, fg, level, theme, spot, inset);
          const bg = inset ? `surface.glass-inset on ${level}` : level;
          if (value < min)
            failures.push({
              theme,
              fg,
              bg,
              backdrop: `a ${name} spot under the scrim`,
              ratio: value,
              min,
            });
        }
      }
    }
  }
  return failures;
}

/** One line per failure, for error messages. */
export function formatFailures(failures) {
  return failures
    .map(
      (f) =>
        `${f.theme}: ${f.fg} on ${f.bg}${f.backdrop ? ` over ${f.backdrop}` : ''} is ${f.ratio.toFixed(2)}:1, needs ${f.min}:1`,
    )
    .join('\n');
}
