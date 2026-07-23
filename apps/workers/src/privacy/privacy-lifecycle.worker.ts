import type { PrivacyLifecycleService } from '@passos/application';

export class PrivacyLifecycleWorker {
  constructor(private readonly privacy: PrivacyLifecycleService) {}

  runTenant(tenantId: string, now = new Date().toISOString()) {
    return Object.freeze({
      tenantId,
      processedAt: now,
      results: Object.freeze(this.privacy.disposeDue(tenantId, now)),
    });
  }
}
