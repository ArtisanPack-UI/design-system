/*
 * Generated from the DTCG source in packages/tokens/tokens. Do not edit; run `npm run tokens`.
 */

/** An email colour role. */
export type EmailRole = "page" | "card" | "text" | "muted" | "border" | "link" | "positive" | "negative" | "button" | "buttonText" | "badge" | "badgeText" | "info" | "infoText" | "infoBorder" | "warning" | "warningText" | "warningBorder";

/** A theme an email is written for. */
export type EmailTheme = "light" | "dark";

/** Fixed hex colours for every role. */
export type EmailPalette = Readonly<Record<EmailRole, string>>;

/** The semantic token each role takes its colour from. */
export const emailRoles = {
  "page": "surface.page",
  "card": "surface.raised",
  "text": "text.default",
  "muted": "text.muted",
  "border": "border.muted",
  "link": "color.primary-text",
  "positive": "color.success-text",
  "negative": "color.error-text",
  "button": "color.primary",
  "buttonText": "color.primary-foreground",
  "badge": "color.secondary-soft",
  "badgeText": "color.secondary-soft-foreground",
  "info": "color.info-soft",
  "infoText": "color.info-soft-foreground",
  "infoBorder": "color.info-border",
  "warning": "color.warning-soft",
  "warningText": "color.warning-soft-foreground",
  "warningBorder": "color.warning-border"
} as const;

/** The font stack: the brand face, then system faces. */
export const emailFontFamily = "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The light and dark palettes, as fixed hex colours. */
export const emailPalettes: Readonly<Record<EmailTheme, EmailPalette>> = {
  "light": {
    "page": "#f0f4f7",
    "card": "#ffffff",
    "text": "#23272b",
    "muted": "#636669",
    "border": "#e2e5e8",
    "link": "#065da0",
    "positive": "#046e30",
    "negative": "#c92f33",
    "button": "#2a75ba",
    "buttonText": "#ffffff",
    "badge": "#e1eaf7",
    "badgeText": "#4e5c6f",
    "info": "#caf1fe",
    "infoText": "#06657b",
    "infoBorder": "#017e9a",
    "warning": "#fee4d0",
    "warningText": "#864900",
    "warningBorder": "#c77007"
  },
  "dark": {
    "page": "#101418",
    "card": "#23272b",
    "text": "#f4f7fb",
    "muted": "#bbbec1",
    "border": "#2d3135",
    "link": "#60aaf3",
    "positive": "#53be70",
    "negative": "#ff726b",
    "button": "#60aaf3",
    "buttonText": "#0a0e11",
    "badge": "#243142",
    "badgeText": "#b2c3d8",
    "info": "#013744",
    "infoText": "#55d3f6",
    "infoBorder": "#0598b9",
    "warning": "#4a2601",
    "warningText": "#ffab63",
    "warningBorder": "#c77007"
  }
};
