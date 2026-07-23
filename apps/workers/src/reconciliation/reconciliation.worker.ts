import type { ReconciliationEvidenceLink } from '@passos/domain';
import type { ReconciliationService } from '@passos/application';

export interface ReconciliationDetectionJob {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly cursor: number;
  readonly detectedAt: string;
  readonly evidence: readonly ReconciliationEvidenceLink[];
}

export class ReconciliationWorker {
  constructor(private readonly service: ReconciliationService) {}

  process(job: ReconciliationDetectionJob) {
    if (job.cursor < 0 || job.evidence.length > 1_000) {
      throw new Error('RECONCILIATION_JOB_BOUNDARY_INVALID');
    }
    return {
      findings: this.service.detect(job),
      nextCursor: job.cursor + job.evidence.length,
      tenantId: job.tenantId,
    };
  }
}
