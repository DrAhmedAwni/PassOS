import { describe, expect, it } from 'vitest';
import { us13ReportingContracts } from '../../apps/api/src/modules/reporting/contracts.js';
describe('US13 reporting contract', () => {
  it('separates reports, exports, movements, reconciliation and audit', () => {
    expect(us13ReportingContracts.report).toMatchObject({
      cursorPagination: true,
      definitions: true,
      freshness: true,
      confidence: true,
    });
    expect(us13ReportingContracts.export).toMatchObject({
      asynchronous: true,
      stepUpRequired: true,
      expiringDownload: true,
    });
    expect(us13ReportingContracts.audit).toMatchObject({
      permissionSeparated: true,
      correlationTimeline: true,
    });
  });
});
