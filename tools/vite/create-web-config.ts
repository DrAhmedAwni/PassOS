import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig, type UserConfig } from 'vite';

export function createWebConfig(projectRoot: string, outputName: string): UserConfig {
  return defineConfig({
    root: projectRoot,
    plugins: [react()],
    resolve: {
      alias: {
        '@passos/ui-web': resolve('packages/ui-web/src/index.ts'),
        '@passos/localization': resolve('packages/localization/src/index.ts'),
        '@passos/api-client': resolve('packages/api-client/src/index.ts'),
      },
    },
    build: {
      outDir: resolve('dist/apps', outputName),
      emptyOutDir: true,
    },
    server: {
      host: '0.0.0.0',
    },
  });
}
