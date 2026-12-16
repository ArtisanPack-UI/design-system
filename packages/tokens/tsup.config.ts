import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', email: 'src/email.ts' },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  outExtension: () => ({ js: '.mjs' }),
});
