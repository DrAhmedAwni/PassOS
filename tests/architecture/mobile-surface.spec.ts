import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const workspace = resolve(__dirname, '../..');

describe('unified PassOS Mobile surface', () => {
  it('uses Expo CNG and one governed identifier for Android and iOS', () => {
    const appConfig = createRequire(import.meta.url)(
      resolve(workspace, 'apps/mobile-app/app.config.js'),
    ) as {
      android: { package: string };
      ios: { bundleIdentifier: string };
      platforms: string[];
      plugins: Array<string | [string, unknown]>;
    };
    const pluginNames = appConfig.plugins.map((plugin) =>
      Array.isArray(plugin) ? plugin[0] : plugin,
    );

    expect(appConfig.platforms).toEqual(['android', 'ios']);
    expect(appConfig.android.package).toBe('com.passos.mobile');
    expect(appConfig.ios.bundleIdentifier).toBe('com.passos.mobile');
    expect(pluginNames).toEqual(
      expect.arrayContaining([
        'expo-dev-client',
        'expo-secure-store',
        'expo-camera',
        'expo-notifications',
        'expo-localization',
        'expo-sqlite',
      ]),
    );
  });

  it('defines governed development, preview, and production EAS builds', () => {
    const eas = JSON.parse(
      readFileSync(resolve(workspace, 'apps/mobile-app/eas.json'), 'utf8'),
    ) as { build: Record<string, unknown> };
    expect(Object.keys(eas.build).sort()).toEqual([
      'base',
      'development',
      'development-simulator',
      'preview',
      'production',
    ]);
  });

  it('treats generated native projects as reproducible build artifacts', () => {
    const ignore = readFileSync(resolve(workspace, '.gitignore'), 'utf8');
    expect(ignore).toContain('apps/mobile-app/android/');
    expect(ignore).toContain('apps/mobile-app/ios/');
  });

  it('does not start User Web as an R1 runtime surface', () => {
    const rootPackage = JSON.parse(readFileSync(resolve(workspace, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(rootPackage.scripts.dev).not.toContain('user-web');
    expect(rootPackage.scripts['dev:mobile']).toBe('nx serve mobile-app');
  });
});
