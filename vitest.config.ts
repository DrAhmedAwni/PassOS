import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@passos/domain': fileURLToPath(new URL('./packages/domain/src/index.ts', import.meta.url)),
      '@passos/application': fileURLToPath(
        new URL('./packages/application/src/index.ts', import.meta.url),
      ),
      '@passos/api-contracts': fileURLToPath(
        new URL('./packages/api-contracts/src/index.ts', import.meta.url),
      ),
      '@passos/observability': fileURLToPath(
        new URL('./packages/observability/src/index.ts', import.meta.url),
      ),
      '@passos/localization': fileURLToPath(
        new URL('./packages/localization/src/index.ts', import.meta.url),
      ),
      '@passos/analytics': fileURLToPath(
        new URL('./packages/analytics/src/index.ts', import.meta.url),
      ),
      '@passos/testing': fileURLToPath(new URL('./packages/testing/src/index.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: [
      'tests/**/*.spec.ts',
      'tests/**/*.test.ts',
      'packages/**/*.spec.ts',
      'apps/**/*.spec.ts',
      'apps/**/*.spec.tsx',
    ],
    coverage: {
      provider: 'v8',
      reportsDirectory: 'coverage',
    },
    restoreMocks: true,
  },
});
