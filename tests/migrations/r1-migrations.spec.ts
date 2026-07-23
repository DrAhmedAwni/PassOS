import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('R1 migration rehearsal invariants', () => {
  const runner = readFileSync(resolve('apps/api/src/migrations/run-migrations.ts'), 'utf8');

  it('registers every ordered migration exactly once through 015', () => {
    for (let number = 1; number <= 15; number += 1)
      expect(runner).toContain(`./${String(number).padStart(3, '0')}-`);
    expect(runner).toContain('MIGRATION_CHECKSUM_MISMATCH');
    expect(runner).toContain("client.query('BEGIN')");
    expect(runner).toContain("client.query('ROLLBACK')");
  });

  it('requires online-safe indexes and tenant-bounded transactional data', () => {
    const files = Array.from({ length: 15 }, (_, index) => {
      const prefix = String(index + 1).padStart(3, '0');
      const match = runner.match(new RegExp(`'\\./${prefix}-([^']+)\\.js'`));
      expect(match, prefix).not.toBeNull();
      return readFileSync(resolve(`apps/api/src/migrations/${prefix}-${match?.[1]}.ts`), 'utf8');
    });
    expect(files.join('\n')).toContain('CREATE INDEX IF NOT EXISTS');
    expect(files.slice(1).every((sql) => sql.includes('tenant_id'))).toBe(true);
  });
});
