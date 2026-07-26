import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { runMigrations } from '../../apps/api/src/migrations/run-migrations.js';

const baseUrl =
  process.env.PASSOS_DATABASE_URL ??
  'postgresql://passos_local:local_only_change_me@localhost:5432/passos';
const parsed = new URL(baseUrl);
const databaseName = `passos_qualification_${randomUUID().replaceAll('-', '')}`;
if (!/^passos_qualification_[a-f0-9]{32}$/.test(databaseName))
  throw new Error('QUALIFICATION_DATABASE_NAME_INVALID');
const adminUrl = new URL(parsed);
adminUrl.pathname = '/postgres';
const qualificationUrl = new URL(parsed);
qualificationUrl.pathname = `/${databaseName}`;

async function main(): Promise<void> {
  const admin = new Pool({ connectionString: adminUrl.toString(), max: 1 });
  let qualification: Pool | undefined;
  const startedAt = performance.now();
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    qualification = new Pool({ connectionString: qualificationUrl.toString(), max: 4 });
    const firstStartedAt = performance.now();
    await runMigrations(qualification, 'qualification-clean-baseline', 'migration-qualification');
    const firstDurationMs = performance.now() - firstStartedAt;
    const journal = await qualification.query<{
      migration_id: string;
      checksum_sha256: string;
      result: string;
    }>(
      `SELECT migration_id,checksum_sha256,result
       FROM migration_journal ORDER BY migration_id`,
    );
    if (
      journal.rows.length !== 28 ||
      journal.rows.some((row) => row.result !== 'succeeded') ||
      journal.rows.at(-1)?.migration_id !== '028-client-invitation-approval'
    )
      throw new Error('MIGRATION_JOURNAL_INCOMPLETE');

    const rerunStartedAt = performance.now();
    await runMigrations(qualification, 'qualification-idempotent-rerun', 'migration-qualification');
    const rerunDurationMs = performance.now() - rerunStartedAt;
    const rerunCount = await qualification.query<{ count: string }>(
      'SELECT count(*)::text count FROM migration_journal',
    );
    if (rerunCount.rows[0]?.count !== '28') throw new Error('MIGRATION_RERUN_NOT_IDEMPOTENT');

    const originalChecksum = journal.rows[0]!.checksum_sha256;
    await qualification.query(
      `UPDATE migration_journal SET checksum_sha256=repeat('0',64)
       WHERE migration_id='001-foundation'`,
    );
    let mismatchRejected = false;
    try {
      await runMigrations(qualification, 'qualification-tamper', 'migration-qualification');
    } catch (error) {
      mismatchRejected = error instanceof Error && error.message === 'MIGRATION_CHECKSUM_MISMATCH';
    }
    if (!mismatchRejected) throw new Error('MIGRATION_CHECKSUM_TAMPER_NOT_REJECTED');
    await qualification.query(
      `UPDATE migration_journal SET checksum_sha256=$1 WHERE migration_id='001-foundation'`,
      [originalChecksum],
    );

    const invalidIndexes = await qualification.query<{ count: string }>(
      `SELECT count(*)::text count FROM pg_index WHERE NOT indisvalid OR NOT indisready`,
    );
    if (invalidIndexes.rows[0]?.count !== '0') throw new Error('MIGRATION_INDEX_INVALID');
    const tenantTables = await qualification.query<{ count: string }>(
      `SELECT count(*)::text count
       FROM information_schema.columns
       WHERE table_schema='public' AND column_name='tenant_id'`,
    );
    const blockingLocks = await qualification.query<{ count: string }>(
      `SELECT count(*)::text count FROM pg_locks
       WHERE granted=false AND database=(SELECT oid FROM pg_database WHERE datname=current_database())`,
    );
    if (blockingLocks.rows[0]?.count !== '0') throw new Error('MIGRATION_BLOCKING_LOCK_REMAINS');
    await qualification.query('SET enable_seqscan=off');
    const planQueries = [
      `SELECT id FROM invitations
       WHERE tenant_id='00000000-0000-4000-8000-000000000001'
         AND host_identity_id='14000000-0000-4000-8000-000000000004'
         AND status='authorized'
       ORDER BY valid_from DESC,id LIMIT 50`,
      `SELECT id FROM access_decisions
       WHERE tenant_id='00000000-0000-4000-8000-000000000001'
         AND outcome='ALLOW'
       ORDER BY occurred_at DESC,id LIMIT 50`,
      `SELECT sequence_id FROM audit_events
       WHERE tenant_id='00000000-0000-4000-8000-000000000001'
       ORDER BY occurred_at DESC,sequence_id DESC LIMIT 50`,
    ];
    const queryPlans: string[] = [];
    for (const query of planQueries) {
      const explained = await qualification.query<{ 'QUERY PLAN': unknown }>(
        `EXPLAIN (FORMAT JSON) ${query}`,
      );
      const serialized = JSON.stringify(explained.rows[0]?.['QUERY PLAN']);
      if (!/Index (Scan|Only Scan)|Bitmap Index Scan/.test(serialized))
        throw new Error('MIGRATION_REPRESENTATIVE_QUERY_NOT_INDEXED');
      queryPlans.push(
        serialized.match(/"Index Name":"([^"]+)"/)?.[1] ??
          serialized.match(/"Node Type":"([^"]+)"/)?.[1] ??
          'indexed-plan',
      );
    }

    process.stdout.write(
      `${JSON.stringify({
        result: 'PASS',
        baseline: 'clean-r1',
        migrations: journal.rows.length,
        latest: journal.rows.at(-1)?.migration_id,
        firstDurationMs: Math.round(firstDurationMs),
        idempotentRerunDurationMs: Math.round(rerunDurationMs),
        checksumTamperRejected: true,
        invalidIndexes: 0,
        blockingLocks: 0,
        tenantScopedTables: Number(tenantTables.rows[0]?.count ?? 0),
        queryPlans,
        resumableBackfills: 'not-applicable-no-r1-migration-backfills',
        totalDurationMs: Math.round(performance.now() - startedAt),
      })}\n`,
    );
  } finally {
    if (qualification) await qualification.end();
    await admin.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname=$1 AND pid<>pg_backend_pid()`,
      [databaseName],
    );
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await admin.end();
  }
}

void main();
