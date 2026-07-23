import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

describe('public API contract boundary', () => {
  it('does not expose persistence implementation models', () => {
    const source = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/\b(typeorm|postgres|queryresult|poolclient|databaseentity)\b/iu);
  });
});
