/**
 * The email palette (#185, G79): the semantic tokens an email uses, resolved
 * to fixed hex colours for light and dark clients. Email clients don't read
 * custom properties, so every colour in an email is a literal from here.
 */
import { resolvedCss, TokenError } from './model.mjs';
import { NOTICE, phpValue } from './formats.mjs';

/** The themes an email is written for. High contrast is left to the client. */
export const EMAIL_THEMES = ['light', 'dark'];

/** Each email role and the semantic token it takes its colour from. */
export const EMAIL_ROLES = {
  page: 'surface.page',
  card: 'surface.raised',
  text: 'text.default',
  muted: 'text.muted',
  border: 'border.muted',
  link: 'color.primary-text',
  positive: 'color.success-text',
  negative: 'color.error-text',
  button: 'color.primary',
  buttonText: 'color.primary-foreground',
  badge: 'color.secondary-soft',
  badgeText: 'color.secondary-soft-foreground',
  info: 'color.info-soft',
  infoText: 'color.info-soft-foreground',
  infoBorder: 'color.info-border',
  warning: 'color.warning-soft',
  warningText: 'color.warning-soft-foreground',
  warningBorder: 'color.warning-border',
};

/**
 * The font stack: the brand face first, then system faces every client has.
 * An email never needs a web font to read well.
 */
export const EMAIL_FONT_FAMILY =
  "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The palettes, `{ light: { page: '#…', … }, dark: { … } }`. */
export function emailPalettes(model) {
  return Object.fromEntries(
    EMAIL_THEMES.map((theme) => [
      theme,
      Object.fromEntries(
        Object.entries(EMAIL_ROLES).map(([role, path]) => {
          const value = resolvedCss(model, path, { theme });
          if (!/^#[0-9a-f]{6}$/i.test(value)) {
            throw new TokenError([
              `Email role ${role} (${path}) must resolve to a hex colour, got ${value}`,
            ]);
          }
          return [role, value.toLowerCase()];
        }),
      ),
    ]),
  );
}

/** The TypeScript module `@artisanpack-ui/tokens/email` serves. */
export function formatEmailTs(model) {
  const palettes = emailPalettes(model);
  const roles = Object.keys(EMAIL_ROLES);
  return [
    `/*\n * ${NOTICE}\n */`,
    '',
    `/** An email colour role. */`,
    `export type EmailRole = ${roles.map((role) => JSON.stringify(role)).join(' | ')};`,
    '',
    `/** A theme an email is written for. */`,
    `export type EmailTheme = ${EMAIL_THEMES.map((theme) => JSON.stringify(theme)).join(' | ')};`,
    '',
    `/** Fixed hex colours for every role. */`,
    `export type EmailPalette = Readonly<Record<EmailRole, string>>;`,
    '',
    `/** The semantic token each role takes its colour from. */`,
    `export const emailRoles = ${JSON.stringify(EMAIL_ROLES, null, 2)} as const;`,
    '',
    `/** The font stack: the brand face, then system faces. */`,
    `export const emailFontFamily = ${JSON.stringify(EMAIL_FONT_FAMILY)};`,
    '',
    `/** The light and dark palettes, as fixed hex colours. */`,
    `export const emailPalettes: Readonly<Record<EmailTheme, EmailPalette>> = ${JSON.stringify(palettes, null, 2)};`,
    '',
  ].join('\n');
}

/** The PHP array Livewire UI Components' email renderer reads. */
export function formatEmailPhp(model) {
  const data = {
    fontFamily: EMAIL_FONT_FAMILY,
    roles: EMAIL_ROLES,
    palettes: emailPalettes(model),
  };
  return `<?php\n\n/**\n * ${NOTICE}\n *\n * @package ArtisanPack_UI\n */\n\nreturn ${phpValue(data, 0)};\n`;
}
