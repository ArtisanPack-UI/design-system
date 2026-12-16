import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // The email palette is read from source, so tests don't need tokens built first.
    alias: {
      '@artisanpack-ui/tokens/email': fileURLToPath(
        new URL('../tokens/src/email.ts', import.meta.url),
      ),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    // The widget tests drive Chromium.
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
