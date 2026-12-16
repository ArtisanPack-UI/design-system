/**
 * @artisanpack-ui/tokens/email
 *
 * The email palette (#185, G79): the semantic tokens an email uses, resolved
 * to fixed hex colours for light and dark clients, and a font stack that
 * falls back to system faces. Email clients don't read custom properties,
 * so an email takes every colour from here.
 *
 * @packageDocumentation
 */
import { emailFontFamily, emailPalettes, emailRoles } from './generated/email';
import type { EmailPalette, EmailRole, EmailTheme } from './generated/email';

export { emailFontFamily, emailPalettes, emailRoles };
export type { EmailPalette, EmailRole, EmailTheme };

/**
 * `#rgb` or `#rrggbb`: the only hex forms the HTML `bgcolor` attribute and
 * Outlook's VML `fillcolor` read as CSS does. `#rgba` and `#rrggbbaa` are
 * parsed there as other colours, and many clients drop alpha anyway.
 */
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#abc` as `#aabbcc`, so every palette value has the generated ones' shape. */
const expandHex = (hex: string): string =>
  hex.length === 4 ? `#${[...hex.slice(1)].map((digit) => digit + digit).join('')}` : hex;

/**
 * The palette for `theme`, with `overrides` (such as a brand preset's
 * primary) laid over it. Overrides must be 6-digit (or 3-digit) hex colours,
 * for a role the palette has; alpha isn't supported in email. Anything else
 * is ignored, so a value can never break out of an inline style or add a
 * key such as `toString`.
 */
export function emailPalette(
  theme: EmailTheme = 'light',
  overrides: Partial<Record<EmailRole, string>> = {},
): EmailPalette {
  const base = emailPalettes[theme === 'dark' ? 'dark' : 'light'];
  const palette: Record<string, string> = { ...base };
  for (const [role, value] of Object.entries(overrides)) {
    if (
      Object.prototype.hasOwnProperty.call(base, role) &&
      typeof value === 'string' &&
      HEX.test(value)
    ) {
      palette[role] = expandHex(value).toLowerCase();
    }
  }
  return Object.freeze(palette) as EmailPalette;
}
