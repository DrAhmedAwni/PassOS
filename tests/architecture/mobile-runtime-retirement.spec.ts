import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

describe('R1 user runtime surface', () => {
  it('does not discover User Web as an Nx runtime project', () => {
    expect(existsSync(resolve(root, 'apps/user-web/project.json'))).toBe(false);
    expect(existsSync(resolve(root, 'apps/user-web/project.archived.json'))).toBe(true);
  });

  it('does not discover the former Android-only scanner as a runtime project', () => {
    expect(existsSync(resolve(root, 'apps/scanner-app/project.json'))).toBe(false);
    expect(existsSync(resolve(root, 'apps/scanner-app/project.archived.json'))).toBe(true);
  });

  it('does not package or deploy a User Web container', () => {
    expect(readFileSync(resolve(root, 'infra/helm/passos/values.yaml'), 'utf8')).not.toContain(
      'passos/user-web',
    );
    expect(readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8')).not.toContain(
      'Dockerfile.user-web',
    );
    expect(readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8')).not.toContain(
      'Dockerfile.scanner-build',
    );
  });

  it('uses Admin Web for hosts and Mobile for pass-holder and staff journeys', () => {
    const quickstart = readFileSync(
      resolve(root, 'specs/001-community-visitor-access/quickstart.md'),
      'utf8',
    );
    expect(quickstart).toContain('PassOS Mobile');
    expect(quickstart).toContain('Open Admin Web as an authorized client host');
    expect(quickstart).not.toContain('Open PassOS Mobile as a host');
  });
});
