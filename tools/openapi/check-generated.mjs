import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const contract = resolve('specs/001-community-visitor-access/contracts/openapi.yaml');
const generated = resolve('packages/api-contracts/src/generated/openapi.ts');
const candidate = resolve('packages/api-contracts/src/generated/openapi.candidate.ts');

try {
  execFileSync('corepack', ['pnpm', 'exec', 'redocly', 'lint', contract], {
    stdio: 'inherit',
    shell: true,
  });
  execFileSync('corepack', ['pnpm', 'exec', 'openapi-typescript', contract, '-o', candidate], {
    stdio: 'inherit',
    shell: true,
  });
  if (readFileSync(generated, 'utf8') !== readFileSync(candidate, 'utf8')) {
    throw new Error('Generated OpenAPI types are stale. Run pnpm openapi:generate.');
  }
} finally {
  rmSync(candidate, { force: true });
}
