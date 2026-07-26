import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';

export class PlatformIntelligenceWorker {
  #lastRefreshDate = '';

  constructor(private readonly pool: Pool) {}

  async processDue(): Promise<boolean> {
    const today = new Date().toISOString().slice(0, 10);
    if (this.#lastRefreshDate !== today) {
      await this.refreshDailyMetrics();
      this.#lastRefreshDate = today;
      return true;
    }
    const queued = await this.processQueuedExport();
    if (queued) return true;
    return this.processScheduledExport();
  }

  private async refreshDailyMetrics(): Promise<void> {
    await this.pool.query(
      `WITH days AS (
         SELECT generate_series(current_date-interval '30 days',current_date,interval '1 day')::date metric_date
       ), client_tenants AS (
         SELECT tenant.id FROM tenants tenant WHERE NOT EXISTS(
           SELECT 1 FROM account_role_assignments assignment
           WHERE assignment.tenant_id=tenant.id AND assignment.role_code='owner'
             AND assignment.lifecycle='active')
       )
       INSERT INTO platform_metric_daily
        (tenant_id,metric_date,qr_passes,scan_attempts,allow_scans,deny_scans,entries,exits,refreshed_at)
       SELECT tenant.id,day.metric_date,
         (SELECT count(*) FROM passes pass WHERE pass.tenant_id=tenant.id
           AND pass.created_at>=day.metric_date AND pass.created_at<day.metric_date+1),
         (SELECT count(*) FROM scan_attempts attempt WHERE attempt.tenant_id=tenant.id
           AND attempt.occurred_at>=day.metric_date AND attempt.occurred_at<day.metric_date+1),
         (SELECT count(*) FROM access_decisions decision WHERE decision.tenant_id=tenant.id
           AND decision.outcome='ALLOW' AND decision.occurred_at>=day.metric_date
           AND decision.occurred_at<day.metric_date+1),
         (SELECT count(*) FROM access_decisions decision WHERE decision.tenant_id=tenant.id
           AND decision.outcome='DENY' AND decision.occurred_at>=day.metric_date
           AND decision.occurred_at<day.metric_date+1),
         (SELECT count(*) FROM movements movement WHERE movement.tenant_id=tenant.id
           AND movement.direction='ENTRY' AND movement.occurred_at>=day.metric_date
           AND movement.occurred_at<day.metric_date+1),
         (SELECT count(*) FROM movements movement WHERE movement.tenant_id=tenant.id
           AND movement.direction='EXIT' AND movement.occurred_at>=day.metric_date
           AND movement.occurred_at<day.metric_date+1),now()
       FROM client_tenants tenant CROSS JOIN days day
       ON CONFLICT(tenant_id,metric_date) DO UPDATE SET
         qr_passes=excluded.qr_passes,scan_attempts=excluded.scan_attempts,
         allow_scans=excluded.allow_scans,deny_scans=excluded.deny_scans,
         entries=excluded.entries,exits=excluded.exits,refreshed_at=excluded.refreshed_at`,
    );
  }

  private async processQueuedExport(): Promise<boolean> {
    return this.transaction(async (client) => {
      const result = await client.query<ExportRow>(
        `SELECT * FROM platform_analytics_export_runs
         WHERE status='queued' ORDER BY requested_at,id FOR UPDATE SKIP LOCKED LIMIT 1`,
      );
      const row = result.rows[0];
      if (row === undefined) return false;
      await completeExport(client, row);
      return true;
    });
  }

  private async processScheduledExport(): Promise<boolean> {
    return this.transaction(async (client) => {
      const result = await client.query<ScheduleRow>(
        `SELECT * FROM platform_analytics_schedules
         WHERE status='active' AND next_run_at<=now()
         ORDER BY next_run_at,id FOR UPDATE SKIP LOCKED LIMIT 1`,
      );
      const schedule = result.rows[0];
      if (schedule === undefined) return false;
      const end = new Date();
      const start = new Date(end.getTime() - cadenceDays(schedule.cadence) * 24 * 60 * 60_000);
      const run: ExportRow = {
        id: randomUUID(),
        schedule_id: schedule.id,
        requested_by: schedule.created_by,
        tenant_id: schedule.tenant_id,
        format: schedule.format,
        period_start: start,
        period_end: end,
      };
      await client.query(
        `INSERT INTO platform_analytics_export_runs
          (id,schedule_id,requested_by,tenant_id,format,status,period_start,period_end)
         VALUES ($1,$2,$3,$4,$5,'queued',$6,$7)`,
        [
          run.id,
          run.schedule_id,
          run.requested_by,
          run.tenant_id,
          run.format,
          run.period_start,
          run.period_end,
        ],
      );
      await completeExport(client, run);
      await client.query(
        `UPDATE platform_analytics_schedules
         SET next_run_at=$2,updated_at=now() WHERE id=$1`,
        [schedule.id, new Date(end.getTime() + cadenceDays(schedule.cadence) * 24 * 60 * 60_000)],
      );
      return true;
    });
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

interface ExportRow {
  id: string;
  schedule_id: string | null;
  requested_by: string;
  tenant_id: string | null;
  format: 'csv' | 'json';
  period_start: Date;
  period_end: Date;
}

interface ScheduleRow {
  id: string;
  tenant_id: string | null;
  cadence: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'json';
  created_by: string;
}

async function completeExport(client: PoolClient, run: ExportRow): Promise<void> {
  const result = await client.query<{
    tenant_id: string;
    metric_date: string;
    qr_passes: string;
    scan_attempts: string;
    allow_scans: string;
    deny_scans: string;
    entries: string;
    exits: string;
  }>(
    `SELECT tenant_id,metric_date::text,qr_passes::text,scan_attempts::text,
            allow_scans::text,deny_scans::text,entries::text,exits::text
     FROM platform_metric_daily
     WHERE ($1::uuid IS NULL OR tenant_id=$1)
       AND metric_date>=$2::date AND metric_date<$3::date
     ORDER BY metric_date,tenant_id`,
    [run.tenant_id, run.period_start, run.period_end],
  );
  const rows = result.rows.map((row) => ({
    tenantId: row.tenant_id,
    date: row.metric_date,
    qrPasses: Number(row.qr_passes),
    scanAttempts: Number(row.scan_attempts),
    allowScans: Number(row.allow_scans),
    denyScans: Number(row.deny_scans),
    entries: Number(row.entries),
    exits: Number(row.exits),
  }));
  const payload =
    run.format === 'json'
      ? { rows }
      : {
          csv: [
            'tenantId,date,qrPasses,scanAttempts,allowScans,denyScans,entries,exits',
            ...rows.map((row) => Object.values(row).join(',')),
          ].join('\n'),
        };
  await client.query(
    `UPDATE platform_analytics_export_runs
     SET status='completed',aggregate_payload=$2::jsonb,completed_at=now()
     WHERE id=$1`,
    [run.id, JSON.stringify(payload)],
  );
}

function cadenceDays(cadence: ScheduleRow['cadence']): number {
  return cadence === 'daily' ? 1 : cadence === 'weekly' ? 7 : 30;
}
