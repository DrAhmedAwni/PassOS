export interface MetricDefinitionRecord {
  readonly id: string;
  readonly version: string;
  readonly evidenceType: string;
  readonly formula: string;
  readonly owner: string;
}
export interface MetricAggregate {
  readonly id: string;
  readonly tenantId: string;
  readonly siteId: string;
  readonly metricId: string;
  readonly definitionVersion: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly timezone: string;
  readonly value: number;
  readonly sourceCount: number;
  readonly freshnessAt: string;
  readonly confidence: 'confirmed' | 'reconciled' | 'partial';
}
export interface ReportJob {
  readonly id: string;
  readonly tenantId: string;
  readonly status: 'queued' | 'running' | 'completed' | 'failed';
  readonly requestedAt: string;
  readonly completedAt?: string;
  readonly errorCode?: string;
}
export interface ExportJob extends ReportJob {
  readonly format: 'csv';
  readonly fileId?: string;
  readonly expiresAt?: string;
}
export interface ReportFilter {
  readonly siteIds: readonly string[];
  readonly from: string;
  readonly to: string;
  readonly timezone: string;
  readonly cursor?: string;
  readonly limit?: number;
}
