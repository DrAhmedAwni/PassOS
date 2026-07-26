import { describe, expect, it } from 'vitest';

import { platformPortfolioMetricDefinitions } from './platform-portfolio.js';

describe('platform portfolio metric definitions', () => {
  it('keeps every cross-client metric aggregate-only and free of personal data', () => {
    expect(platformPortfolioMetricDefinitions.length).toBeGreaterThanOrEqual(10);
    expect(new Set(platformPortfolioMetricDefinitions.map((item) => item.id)).size).toBe(
      platformPortfolioMetricDefinitions.length,
    );
    expect(
      platformPortfolioMetricDefinitions.every(
        (item) => item.version === '1.0.0' && item.aggregateOnly && item.personalDataExcluded,
      ),
    ).toBe(true);
  });

  it('separates scans and decisions from confirmed movement evidence', () => {
    expect(
      platformPortfolioMetricDefinitions.find((item) => item.id === 'scan-attempts')?.evidence,
    ).toBe('scan_attempts.occurred_at');
    expect(
      platformPortfolioMetricDefinitions.find((item) => item.id === 'confirmed-entries')?.evidence,
    ).toBe('movements.occurred_at');
  });
});
