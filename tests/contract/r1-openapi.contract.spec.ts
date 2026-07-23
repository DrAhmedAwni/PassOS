import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve('specs/001-community-visitor-access/contracts/openapi.yaml'),
  'utf8',
);

describe('R1 OpenAPI completeness and compatibility', () => {
  it('assigns every route operation one unique stable operation ID', () => {
    const paths = [...source.matchAll(/^  (\/[^:]+):$/gm)].map((match) => match[1]);
    const operationIds = [...source.matchAll(/^\s+operationId: ([A-Za-z0-9]+)$/gm)].map(
      (match) => match[1],
    );
    const methods = [...source.matchAll(/^\s{4}(get|post|put|patch|delete):$/gm)];
    expect(paths.length).toBeGreaterThanOrEqual(50);
    expect(operationIds).toHaveLength(methods.length);
    expect(new Set(operationIds).size).toBe(operationIds.length);
  });

  it('declares a governed 4XX error envelope for every operation', () => {
    const operationBlocks = source
      .split(/(?=^\s{4}(?:get|post|put|patch|delete):$)/gm)
      .filter((block) => block.includes('operationId:'))
      .map((block) => block.split(/(?=^  \/|^components:)/m)[0]);
    expect(operationBlocks.length).toBeGreaterThanOrEqual(50);
    for (const block of operationBlocks) {
      const operationId = block.match(/operationId: ([A-Za-z0-9]+)/)?.[1];
      expect(block, operationId).toMatch(/'4\d\d': \{ \$ref: '#\/components\/responses\/Error' \}/);
    }
  });

  it('defines tenant context, idempotency, bounded pagination and common envelopes', () => {
    expect(source).toContain('name: X-Tenant-Id');
    expect(source).toContain('name: Idempotency-Key');
    expect(source).toMatch(/PageCursor:[\s\S]*at most 100 items per page/);
    expect(source).toContain('Envelope:');
    expect(source).toContain('ErrorEnvelope:');
    expect(source).toContain('correlationId:');
    expect(source).toContain('reasonCode:');
  });

  it('keeps generated-client compatibility under the R1 versioned contract', () => {
    expect(source).toContain('version: 1.0.0-draft');
    expect(source).toContain('operationId: validateScan');
    expect(source).toContain('operationId: confirmAccessDecision');
    expect(source).toContain('operationId: createSupportSession');
    expect(source).toContain('operationId: listEntitlements');
  });
});
