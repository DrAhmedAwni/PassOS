import pg from 'pg';

import { PostgresCommercialService } from '../../apps/api/src/adapters/postgresql/commercial.service.js';
import { PostgresPlatformAnalyticsService } from '../../apps/api/src/adapters/postgresql/platform-analytics.service.js';
import { PostgresPlatformIntelligenceService } from '../../apps/api/src/adapters/postgresql/platform-intelligence.service.js';
import { PostgresSupportService } from '../../apps/api/src/adapters/postgresql/support.service.js';
import { PlatformIntelligenceWorker } from '../../apps/workers/src/analytics/platform-intelligence.worker.js';

const connectionString = process.env.PASSOS_DATABASE_URL;
if (!connectionString) throw new Error('PASSOS_DATABASE_URL_REQUIRED');

const pool = new pg.Pool({ connectionString });
const commercial = new PostgresCommercialService(pool);
const support = new PostgresSupportService(pool);
const analytics = new PostgresPlatformAnalyticsService(pool);
const intelligence = new PostgresPlatformIntelligenceService(pool);
const intelligenceWorker = new PlatformIntelligenceWorker(pool);

async function main(): Promise<void> {
  try {
    const actors = await pool.query<{
      owner_id: string;
      client_id: string;
      tenant_id: string;
    }>(
      `SELECT
         (SELECT account.id FROM accounts account
          JOIN account_role_assignments assignment ON assignment.account_id=account.id
          WHERE assignment.role_code='owner' AND assignment.lifecycle='active' LIMIT 1) owner_id,
         (SELECT account.id FROM accounts account
          WHERE account.oidc_subject='client-admin-local' LIMIT 1) client_id,
         (SELECT id FROM tenants WHERE reference='synthetic-tenant-2') tenant_id`,
    );
    const actor = actors.rows[0];
    if (!actor?.owner_id || !actor.client_id || !actor.tenant_id) {
      throw new Error('OWNER_PORTAL_QUALIFICATION_SEED_REQUIRED');
    }
    const tenantId = actor.tenant_id;
    const owner = {
      actorId: actor.owner_id,
      permissions: ['*'],
      stepUpAt: new Date().toISOString(),
    };
    const client = { actorId: actor.client_id, permissions: ['*'], tenantId };
    await commercial.provision(owner, tenantId, {
      supportTier: 'priority',
      providerReference: 'local-provider',
      packageLines: [
        { capability: 'visitor-passes', quantity: 1000 },
        { capability: 'scanner-devices', quantity: 10 },
      ],
    });
    const summary = await commercial.summary(owner, tenantId);
    const preview = await commercial.impactPreview(owner, tenantId, 'limited');
    await commercial.recordProviderState(owner, tenantId, {
      status: 'active',
      providerReference: 'local-provider',
    });
    const requested = await support.request(owner, {
      tenantId,
      purpose: 'Runtime boundary verification',
      scope: ['configuration'],
      allowedActions: ['view'],
      durationMinutes: 30,
    });
    let crossTenantApprovalDenied = false;
    try {
      await support.approve(
        { ...owner, tenantId: '00000000-0000-4000-8000-000000000001' },
        requested.id,
      );
    } catch {
      crossTenantApprovalDenied = true;
    }
    const approved = await support.approve(client, requested.id);
    const extension = await support.extend(owner, approved.id, 15);
    const approvedExtension = await support.approve(client, extension.id);
    const sessions = await support.list(owner, tenantId);
    const replaced = sessions.find((session) => session.id === approved.id);
    await support.revokeByTenant(client, approvedExtension.id);
    const audit = await commercial.platformAudit(owner, tenantId);
    const to = new Date();
    const portfolio = await analytics.overview(owner, {
      from: new Date(to.getTime() - 30 * 24 * 60 * 60_000).toISOString(),
      to: to.toISOString(),
    });
    await intelligence.configureBilling(owner, tenantId, {
      currency: 'EGP',
      billingCycle: 'monthly',
      basePriceMinor: 100_000,
      passUnitPriceMinor: 100,
      scanUnitPriceMinor: 25,
      taxBasisPoints: 1_400,
    });
    const invoice = await intelligence.createInvoice(owner, tenantId, {
      periodStart: '2026-07-01T00:00:00.000Z',
      periodEnd: '2026-08-01T00:00:00.000Z',
      issue: true,
    });
    await intelligence.createSchedule(owner, {
      name: 'Owner runtime qualification',
      tenantId,
      cadence: 'monthly',
      format: 'json',
      recipients: [],
    });
    const queuedExport = await intelligence.runExport(owner, { tenantId, format: 'json' });
    await intelligenceWorker.processDue();
    await intelligenceWorker.processDue();
    const exportResult = await intelligence.exportContent(owner, queuedExport.id);
    const businessIntelligence = await intelligence.overview(owner);
    const valid =
      summary.account?.supportTier === 'priority' &&
      summary.entitlements.length === 2 &&
      preview.accessTruthPreserved &&
      crossTenantApprovalDenied &&
      approved.status === 'active' &&
      extension.status === 'requested' &&
      approvedExtension.status === 'active' &&
      replaced?.status === 'ended' &&
      portfolio.totals.clients >= 1 &&
      portfolio.privacy.aggregateOnly &&
      portfolio.privacy.personalDataIncluded === false &&
      Number(invoice.total_minor) >= 100_000 &&
      businessIntelligence.health.api === 'healthy' &&
      businessIntelligence.onboarding.some((item) => item.tenantId === tenantId) &&
      businessIntelligence.finance.profiles.some((item) => item.tenantId === tenantId) &&
      businessIntelligence.schedules.some((item) => item.name === 'Owner runtime qualification') &&
      exportResult.status === 'completed' &&
      exportResult.payload !== null &&
      audit.length >= 8;
    if (!valid) throw new Error('OWNER_PORTAL_RUNTIME_QUALIFICATION_FAILED');
    console.log(
      JSON.stringify({
        status: 'passed',
        entitlements: summary.entitlements.length,
        crossTenantApprovalDenied,
        extensionRequiresReapproval: extension.status === 'requested',
        approvedExtensionReplacesOriginal: replaced?.status === 'ended',
        analyticsClients: portfolio.totals.clients,
        analyticsAggregateOnly: portfolio.privacy.aggregateOnly,
        invoiceTotalMinor: Number(invoice.total_minor),
        onboardingClients: businessIntelligence.onboarding.length,
        platformHealth: businessIntelligence.health.api,
        analyticsExport: exportResult.status,
        auditEvents: audit.length,
      }),
    );
  } finally {
    await pool.end();
  }
}

void main();
