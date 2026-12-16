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
 * The palette for `theme`, with `overrides` (such as a brand preset's
 * primary) laid over it. Overrides must be hex colours; anything else is
 * ignored, so a value can never break out of an inline style.
 */
export function emailPalette(
  theme: EmailTheme = 'light',
  overrides: Partial<Record<EmailRole, string>> = {},
): EmailPalette {
  const base = emailPalettes[theme === 'dark' ? 'dark' : 'light'];
  const palette: Record<string, string> = { ...base };
  for (const [role, value] of Object.entries(overrides)) {
    if (
      role in base &&
      typeof value === 'string' &&
      /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)
    ) {
      palette[role] = value.toLowerCase();
    }
  }
  return Object.freeze(palette) as EmailPalette;
}
