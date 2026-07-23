import type { OfflineCredentialProjection } from '@passos/domain';
import type { OfflineBundleService } from '@passos/application';

export interface OfflineBundleJob {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly deviceId: string;
  readonly direction: 'entry' | 'exit';
  readonly offlineEnabled: boolean;
  readonly deviceApproved: boolean;
  readonly riskTier: 'low' | 'high';
  readonly policyVersionId: string;
  readonly configurationVersionId: string;
  readonly credentials: readonly OfflineCredentialProjection[];
  readonly issuedAt: string;
  readonly expiresAt: string;
}

/**
 * Queue adapter for deterministic bundle publication. Retry safety is provided
 * by monotonically versioned bundles; a newer published version supersedes,
 * but never mutates, the previous artifact.
 */
export class OfflineBundleWorker {
  constructor(private readonly bundles: OfflineBundleService) {}

  process(job: OfflineBundleJob) {
    return this.bundles.generate(job);
  }
}
