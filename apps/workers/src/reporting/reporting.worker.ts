import type { ReportingService, ReportingAuthority } from '@passos/application';
import type { ReportFilter } from '@passos/domain';

export class ReportingWorker {
  constructor(private readonly reports: ReportingService) {}
  refresh(input: {
    tenantId: string;
    siteId: string;
    from: string;
    to: string;
    timezone: string;
    now: string;
  }) {
    return this.reports.rebuild(
      input.tenantId,
      input.siteId,
      input.from,
      input.to,
      input.timezone,
      input.now,
    );
  }
  exportCsv(authority: ReportingAuthority, filter: ReportFilter, now: string) {
    const report = this.reports.query(
      { ...authority, permissions: [...authority.permissions, 'reports:view'] },
      filter,
    );
    const headers = ['id', 'type', 'siteId', 'occurredAt', 'outcome', 'direction'];
    const lines = [
      headers.join(','),
      ...report.items.map((row) =>
        headers.map((name) => csvCell(row[name as keyof typeof row])).join(','),
      ),
    ];
    return Object.freeze({
      content: lines.join('\r\n'),
      contentType: 'text/csv',
      expiresAt: new Date(Date.parse(now) + 15 * 60_000).toISOString(),
    });
  }
}

export function csvCell(value: unknown): string {
  let text =
    value === undefined || value === null
      ? ''
      : typeof value === 'string'
        ? value
        : typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint'
          ? String(value)
          : (JSON.stringify(value) ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
