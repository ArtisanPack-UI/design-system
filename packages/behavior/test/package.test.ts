/**
 * Packaging: the CommonJS declarations must only import modules that
 * CommonJS can require. `dist/index.d.cts` imports the email palette types
 * from `@artisanpack-ui/tokens`, so every tokens entry it names needs a
 * `require` condition with its own types (no TS1479 for strict CJS consumers).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const declarations = join(__dirname, '..', 'dist', 'index.d.cts');
const tokensPackage = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'tokens', 'package.json'), 'utf8'),
) as { exports: Record<string, unknown> };

describe('CommonJS declarations', () => {
  it.skipIf(!existsSync(declarations))(
    'import only tokens entries that CommonJS can require',
    () => {
      const source = readFileSync(declarations, 'utf8');
      const specifiers = [...source.matchAll(/from '(@artisanpack-ui\/tokens[^']*)'/g)].map(
        (match) => match[1] as string,
      );

      for (const specifier of specifiers) {
        const subpath = `.${specifier.slice('@artisanpack-ui/tokens'.length)}`;
        const entry = tokensPackage.exports[subpath] as
          { require?: { types?: string; default?: string } } | undefined;

        expect(entry?.require?.types, specifier).toMatch(/\.d\.cts$/);
        expect(entry?.require?.default, specifier).toMatch(/\.cjs$/);

        const tokensDist = join(__dirname, '..', '..', 'tokens');
        expect(existsSync(join(tokensDist, entry!.require!.types!)), specifier).toBe(true);
        expect(existsSync(join(tokensDist, entry!.require!.default!)), specifier).toBe(true);
      }
    },
  );
});
