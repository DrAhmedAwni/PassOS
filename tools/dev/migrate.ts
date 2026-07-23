import { createPostgresPool } from '../../apps/api/src/adapters/postgresql/database.js';
import { runMigrations } from '../../apps/api/src/migrations/run-migrations.js';

async function main(): Promise<void> {
  const pool = createPostgresPool({
    connectionString:
      process.env.PASSOS_DATABASE_URL ??
      'postgresql://passos_local:local_only_change_me@localhost:5432/passos',
  });

  try {
    await runMigrations(
      pool,
      process.env.PASSOS_BUILD_REFERENCE ?? 'local-development',
      process.env.USERNAME ?? 'local-developer',
    );
  } finally {
    await pool.end();
  }
}

void main();
