import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', email: 'src/email.ts' },
  // CommonJS too, so behavior's `.d.cts` declarations, which import the email
  // palette types, resolve for strict CommonJS consumers (no TS1479).
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  outExtension: ({ format }) => ({ js: format === 'cjs' ? '.cjs' : '.mjs' }),
});
