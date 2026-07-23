import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface NxProject {
  readonly name: string;
  readonly tags?: readonly string[];
  readonly targets?: Readonly<Record<string, unknown>>;
}

const workspaceRoot = resolve(import.meta.dirname, '../..');

function filesBelow(root: string, suffix: string): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root).flatMap((entry) => {
    const path = join(root, entry);
    return statSync(path).isDirectory()
      ? filesBelow(path, suffix)
      : path.endsWith(suffix)
        ? [path]
        : [];
  });
}

function readProjects(): NxProject[] {
  return [
    ...filesBelow(join(workspaceRoot, 'apps'), 'project.json'),
    ...filesBelow(join(workspaceRoot, 'packages'), 'project.json'),
  ].map((path) => JSON.parse(readFileSync(path, 'utf8')) as NxProject);
}

describe('PassOS architecture boundaries', () => {
  it('registers every planned application and shared package with Nx tags and quality targets', () => {
    const projects = readProjects();
    const expected = [
      'api',
      'workers',
      'user-web',
      'admin-web',
      'platform-console',
      'scanner-app',
      'domain',
      'application',
      'api-contracts',
      'api-client',
      'authorization',
      'configuration',
      'design-tokens',
      'ui-web',
      'localization',
      'analytics',
      'observability',
      'testing',
    ];

    expect(projects.map(({ name }) => name).sort()).toEqual(expected.sort());
    for (const project of projects) {
      expect(project.tags?.length, `${project.name} must declare boundary tags`).toBeGreaterThan(1);
      expect(project.targets).toMatchObject({
        build: expect.any(Object),
        lint: expect.any(Object),
        test: expect.any(Object),
        typecheck: expect.any(Object),
      });
    }
  });

  it('keeps domain source free of framework, persistence, broker, cache, HTTP, and UI imports', () => {
    const forbidden = [
      '@nestjs/',
      'typeorm',
      'redis',
      'bullmq',
      'fastify',
      'react',
      'react-native',
      'node:',
    ];

    for (const path of filesBelow(join(workspaceRoot, 'packages/domain/src'), '.ts')) {
      const source = readFileSync(path, 'utf8');
      for (const dependency of forbidden) {
        expect(source, `${relative(workspaceRoot, path)} imports ${dependency}`).not.toContain(
          `from '${dependency}`,
        );
      }
    }
  });

  it('provides all required ignore and governance files', () => {
    for (const path of [
      '.dockerignore',
      '.gitignore',
      '.npmignore',
      '.prettierignore',
      '.nvmrc',
      'docs/engineering/dependency-register.md',
      'docs/engineering/configuration.md',
    ]) {
      expect(existsSync(join(workspaceRoot, path)), `${path} must exist`).toBe(true);
    }
  });
});
