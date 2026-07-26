import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { User } from 'oidc-client-ts';

import {
  createPlatformApi,
  type AuditEvent,
  type CommercialSummary,
  type ImpactPreview,
  type PlatformAnalytics,
  type PlatformIntelligence,
  type PlatformSession,
  type SupportSession,
  type TenantSummary,
} from './platform/api.js';
import { restorePlatformUser, signInPlatform, signOutPlatform } from './platform/auth.js';
import './styles.css';

type Language = 'en' | 'ar';
type Section =
  | 'overview'
  | 'clients'
  | 'commercial'
  | 'health'
  | 'onboarding'
  | 'security'
  | 'finance'
  | 'exports'
  | 'support'
  | 'audit';
const lifecycleStates = ['active', 'limited', 'suspended', 'offboarding', 'ended'] as const;

export function App(): React.JSX.Element {
  const [language, setLanguage] = useState<Language>('en');
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<PlatformSession | null>(null);
  const [tenants, setTenants] = useState<readonly TenantSummary[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [section, setSection] = useState<Section>('overview');
  const [message, setMessage] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void restorePlatformUser()
      .then(async (restored) => {
        setUser(restored);
        if (restored !== null) {
          const api = createPlatformApi(restored.access_token);
          const restoredSession = await api.session();
          setSession(restoredSession);
          if (restoredSession.memberships.some((item) => item.roleCode === 'owner')) {
            const clients = await api.tenants();
            setTenants(clients);
            setSelectedTenantId(clients[0]?.id ?? '');
          }
        }
      })
      .catch((error: unknown) =>
        setMessage(error instanceof Error ? error.message : 'Platform sign-in failed.'),
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <main className="centered">Loading PassOS Platform Owner…</main>;
  if (user === null) return <OwnerLogin />;
  const owner = session?.memberships.some((item) => item.roleCode === 'owner') === true;
  if (!owner) return <WrongPortal />;

  const api = createPlatformApi(user.access_token);
  const refreshTenants = async () => {
    const clients = await api.tenants();
    setTenants(clients);
    setSelectedTenantId((current) => current || clients[0]?.id || '');
  };
  const labels: Record<Section, readonly [string, string]> = {
    overview: ['Portfolio analytics', 'تحليلات المنصة'],
    clients: ['Clients & subscriptions', 'العملاء والاشتراكات'],
    commercial: ['Entitlements & lifecycle', 'الباقات ودورة الحياة'],
    health: ['Platform health', 'صحة المنصة'],
    onboarding: ['Client onboarding', 'تفعيل العملاء'],
    security: ['Security & privacy', 'الأمن والخصوصية'],
    finance: ['Revenue & billing', 'الإيرادات والفوترة'],
    exports: ['Scheduled reports', 'التقارير المجدولة'],
    support: ['Support access', 'وصول الدعم'],
    audit: ['Audit evidence', 'سجل التدقيق'],
  };
  return (
    <div className="shell" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language}>
      <aside>
        <div>
          <p className="eyebrow">PASSOS</p>
          <h1>{language === 'ar' ? 'مالك المنصة' : 'Platform Owner'}</h1>
          <p className="aside-copy">
            {language === 'ar'
              ? 'الإدارة التجارية والتشغيلية'
              : 'Commercial and operational control'}
          </p>
        </div>
        <nav aria-label="Platform owner navigation">
          {(Object.keys(labels) as Section[]).map((item) => (
            <button
              className={section === item ? 'nav-active' : 'nav-button'}
              key={item}
              onClick={() => setSection(item)}
              type="button"
            >
              {labels[item][language === 'en' ? 0 : 1]}
            </button>
          ))}
        </nav>
        <div className="aside-actions">
          <button className="quiet" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}>
            {language === 'en' ? 'العربية' : 'English'}
          </button>
          <button className="quiet" onClick={() => void signOutPlatform()}>
            {language === 'ar' ? 'تسجيل الخروج' : 'Sign out'}
          </button>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">{language === 'ar' ? 'مركز التحكم' : 'CONTROL CENTER'}</p>
            <h2>{labels[section][language === 'en' ? 0 : 1]}</h2>
          </div>
          {tenants.length > 0 && ['commercial', 'support', 'audit'].includes(section) ? (
            <label className="tenant-picker">
              {language === 'ar' ? 'سياق العميل' : 'Client context'}
              <select
                onChange={(event) => setSelectedTenantId(event.target.value)}
                value={selectedTenantId}
              >
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </header>
        {message ? (
          <p className="notice" role="status">
            {message}
          </p>
        ) : null}
        {section === 'overview' ? (
          <Overview api={api} language={language} tenants={tenants} />
        ) : section === 'clients' ? (
          <ClientsWorkspace
            api={api}
            language={language}
            onMessage={setMessage}
            onRefresh={refreshTenants}
            tenants={tenants}
          />
        ) : ['health', 'onboarding', 'security', 'finance', 'exports'].includes(section) ? (
          <IntelligenceWorkspace
            api={api}
            kind={section as 'health' | 'onboarding' | 'security' | 'finance' | 'exports'}
            language={language}
            onMessage={setMessage}
            tenants={tenants}
          />
        ) : selectedTenantId === '' ? (
          <EmptyClients language={language} />
        ) : section === 'commercial' ? (
          <CommercialWorkspace
            api={api}
            language={language}
            onMessage={setMessage}
            tenantId={selectedTenantId}
          />
        ) : section === 'support' ? (
          <SupportWorkspace
            api={api}
            language={language}
            onMessage={setMessage}
            tenantId={selectedTenantId}
          />
        ) : (
          <AuditWorkspace api={api} language={language} tenantId={selectedTenantId} />
        )}
      </main>
    </div>
  );
}

function OwnerLogin() {
  return (
    <main className="centered">
      <section className="login-card">
        <p className="eyebrow">PASSOS PLATFORM OWNER</p>
        <h1>Run the PassOS platform</h1>
        <p>Private access for subscriptions, lifecycle governance, support, and audit evidence.</p>
        <button onClick={() => void signInPlatform()} type="button">
          Sign in as platform owner
        </button>
        <a href="http://localhost:4201">Go to Client Control Center</a>
      </section>
    </main>
  );
}

function WrongPortal() {
  return (
    <main className="centered">
      <section className="login-card">
        <h1>Platform owner access required</h1>
        <p>This account belongs in the Client Control Center.</p>
        <button onClick={() => void signInPlatform()} type="button">
          Switch to Platform Owner account
        </button>
        <a href="http://localhost:4201">Open Client Control Center</a>
        <button className="quiet" onClick={() => void signOutPlatform()} type="button">
          Sign out completely
        </button>
      </section>
    </main>
  );
}

function Overview({
  api,
  language,
  tenants,
}: {
  api: Api;
  language: Language;
  tenants: readonly TenantSummary[];
}) {
  const [days, setDays] = useState(30);
  const [tenantId, setTenantId] = useState('');
  const [analytics, setAnalytics] = useState<PlatformAnalytics>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60_000);
    setError(undefined);
    void api
      .analytics({
        from: from.toISOString(),
        to: to.toISOString(),
        ...(tenantId === '' ? {} : { tenantId }),
      })
      .then(setAnalytics)
      .catch((reason: unknown) => {
        setAnalytics(undefined);
        setError(
          reason instanceof Error
            ? reason.message
            : localize(language, 'Analytics could not be loaded.', 'تعذر تحميل التحليلات.'),
        );
      });
  }, [api, days, language, tenantId]);
  const totals = analytics?.totals;
  const formatter = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US');
  return (
    <>
      <div className="analytics-intro">
        <p className="lead">
          {language === 'ar'
            ? 'راقب استخدام جميع العملاء للتصاريح والمسح والحركة دون عرض بيانات السكان أو الزوار.'
            : 'Monitor pass, scanning, and movement usage across every client without exposing resident or visitor data.'}
        </p>
        <div className="analytics-filters" aria-label="Analytics filters">
          <label>
            {language === 'ar' ? 'العميل' : 'Client'}
            <select onChange={(event) => setTenantId(event.target.value)} value={tenantId}>
              <option value="">{language === 'ar' ? 'كل العملاء' : 'All clients'}</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {language === 'ar' ? 'الفترة' : 'Period'}
            <select onChange={(event) => setDays(Number(event.target.value))} value={days}>
              <option value={7}>{language === 'ar' ? 'آخر ٧ أيام' : 'Last 7 days'}</option>
              <option value={30}>{language === 'ar' ? 'آخر ٣٠ يوماً' : 'Last 30 days'}</option>
              <option value={90}>{language === 'ar' ? 'آخر ٩٠ يوماً' : 'Last 90 days'}</option>
              <option value={365}>{language === 'ar' ? 'آخر سنة' : 'Last year'}</option>
            </select>
          </label>
        </div>
      </div>
      {error ? <p className="notice">{error}</p> : null}
      {analytics === undefined || totals === undefined ? (
        <p className="notice">
          {language === 'ar' ? 'جارٍ تحميل مؤشرات الاستخدام…' : 'Loading usage metrics…'}
        </p>
      ) : (
        <>
          <div className="metric-grid analytics-metrics">
            <Metric
              label={language === 'ar' ? 'العملاء النشطون' : 'Active clients'}
              value={`${formatter.format(totals.activeClients)} / ${formatter.format(totals.clients)}`}
              tone="healthy"
            />
            <Metric
              label={language === 'ar' ? 'تصاريح QR المنشأة' : 'QR passes created'}
              value={formatter.format(totals.qrPasses)}
            />
            <Metric
              label={language === 'ar' ? 'محاولات المسح' : 'Scan attempts'}
              value={formatter.format(totals.scanAttempts)}
            />
            <Metric
              label={language === 'ar' ? 'نسبة السماح' : 'Allow rate'}
              value={`${formatter.format(totals.allowRate)}%`}
              tone="healthy"
            />
            <Metric
              label={language === 'ar' ? 'الدخول المؤكد' : 'Confirmed entries'}
              value={formatter.format(totals.entries)}
            />
            <Metric
              label={language === 'ar' ? 'الخروج المؤكد' : 'Confirmed exits'}
              value={formatter.format(totals.exits)}
            />
            <Metric
              label={language === 'ar' ? 'حسابات العملاء' : 'Client accounts'}
              value={formatter.format(totals.accounts)}
            />
            <Metric
              label={language === 'ar' ? 'أجهزة المسح النشطة' : 'Active scanners'}
              value={formatter.format(totals.activeDevices)}
            />
          </div>
          <TrendChart analytics={analytics} language={language} />
          <section className="card">
            <div className="section-title">
              <div>
                <h3>{language === 'ar' ? 'مقارنة استخدام العملاء' : 'Client usage comparison'}</h3>
                <p>
                  {language === 'ar'
                    ? 'إجماليات تشغيلية مجمعة فقط، بدون بيانات شخصية أو محتوى رمز QR.'
                    : 'Aggregated operational totals only, with no personal data or QR credential material.'}
                </p>
              </div>
              <small>
                {language === 'ar' ? 'آخر تحديث: ' : 'Generated: '}
                {new Date(analytics.generatedAt).toLocaleString(
                  language === 'ar' ? 'ar-EG' : 'en-US',
                )}
              </small>
            </div>
            <DataTable
              columns={
                language === 'ar'
                  ? [
                      'العميل',
                      'الاشتراك',
                      'الحسابات',
                      'الدعوات',
                      'التصاريح',
                      'المسح',
                      'السماح',
                      'الرفض',
                      'الدخول',
                      'الخروج',
                      'الأجهزة',
                      'آخر نشاط',
                    ]
                  : [
                      'Client',
                      'Subscription',
                      'Accounts',
                      'Invites',
                      'QR passes',
                      'Scans',
                      'Allows',
                      'Denies',
                      'Entries',
                      'Exits',
                      'Devices',
                      'Last activity',
                    ]
              }
              emptyLabel={localize(
                language,
                'No client usage in this period.',
                'لا يوجد استخدام في هذه الفترة.',
              )}
              rows={analytics.clients.map((client) => [
                client.name,
                `${client.supportTier} / ${client.subscriptionStatus}`,
                formatter.format(client.accounts),
                formatter.format(client.invitations),
                formatter.format(client.qrPasses),
                formatter.format(client.scanAttempts),
                formatter.format(client.allowScans),
                formatter.format(client.denyScans),
                formatter.format(client.entries),
                formatter.format(client.exits),
                formatter.format(client.activeDevices),
                client.lastActivityAt
                  ? new Date(client.lastActivityAt).toLocaleString(
                      language === 'ar' ? 'ar-EG' : 'en-US',
                    )
                  : '—',
              ])}
            />
          </section>
        </>
      )}
    </>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone?: 'healthy' | 'warning';
}) {
  return (
    <article className="metric">
      <span>{label}</span>
      <strong className={tone}>{value}</strong>
    </article>
  );
}

function IntelligenceWorkspace({
  api,
  kind,
  language,
  onMessage,
  tenants,
}: {
  api: Api;
  kind: 'health' | 'onboarding' | 'security' | 'finance' | 'exports';
  language: Language;
  onMessage: (value: string) => void;
  tenants: readonly TenantSummary[];
}) {
  const [intelligence, setIntelligence] = useState<PlatformIntelligence>();
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState({
    tenantId: tenants[0]?.id ?? '',
    currency: 'EGP',
    billingCycle: 'monthly' as 'monthly' | 'annual',
    basePrice: 0,
    passPrice: 0,
    scanPrice: 0,
    taxPercent: 14,
  });
  const [schedule, setSchedule] = useState({
    name: 'Monthly owner usage report',
    tenantId: '',
    cadence: 'monthly' as 'daily' | 'weekly' | 'monthly',
    format: 'csv' as 'csv' | 'json',
    recipients: '',
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setIntelligence(await api.intelligence());
    } catch (reason) {
      onMessage(
        reason instanceof Error
          ? reason.message
          : localize(
              language,
              'Owner intelligence could not be loaded.',
              'تعذر تحميل مؤشرات المالك.',
            ),
      );
    } finally {
      setLoading(false);
    }
  }, [api, language, onMessage]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (loading || intelligence === undefined) {
    return (
      <p className="notice">
        {localize(language, 'Loading platform intelligence…', 'جارٍ تحميل مؤشرات المنصة…')}
      </p>
    );
  }

  const number = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US');
  const date = (value?: string) =>
    value === undefined
      ? '—'
      : new Date(value).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US');
  const money = (minor: number, currency: string) =>
    new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
      style: 'currency',
      currency,
    }).format(minor / 100);

  if (kind === 'health') {
    const health = intelligence.health;
    return (
      <>
        <p className="lead">
          {localize(
            language,
            'A live operational summary of core services, notification delivery, queues, devices, and active support.',
            'ملخص تشغيلي مباشر للخدمات الأساسية وتسليم الإشعارات والطوابير والأجهزة والدعم النشط.',
          )}
        </p>
        <div className="metric-grid">
          <Metric
            label={localize(language, 'API', 'واجهة API')}
            value={health.api}
            tone="healthy"
          />
          <Metric
            label={localize(language, 'Database', 'قاعدة البيانات')}
            value={health.database}
            tone="healthy"
          />
          <Metric
            label={localize(language, 'Notification delivery (24h)', 'تسليم الإشعارات (٢٤ ساعة)')}
            value={`${number.format(health.notificationDeliveryRate)}%`}
            tone={health.notificationDeliveryRate >= 95 ? 'healthy' : 'warning'}
          />
          <Metric
            label={localize(language, 'Pending outbox events', 'أحداث معلقة')}
            value={number.format(health.outbox.pending)}
            tone={health.outbox.pending > 0 ? 'warning' : 'healthy'}
          />
          <Metric
            label={localize(language, 'Unavailable devices', 'أجهزة غير متاحة')}
            value={number.format(health.devices.unavailable)}
            tone={health.devices.unavailable > 0 ? 'warning' : 'healthy'}
          />
          <Metric
            label={localize(language, 'Subscriptions in grace', 'اشتراكات في المهلة')}
            value={number.format(health.subscriptionsInGrace)}
            tone={health.subscriptionsInGrace > 0 ? 'warning' : 'healthy'}
          />
        </div>
        <section className="card">
          <div className="section-title">
            <div>
              <h3>{localize(language, 'Operational detail', 'التفاصيل التشغيلية')}</h3>
              <p>
                {localize(
                  language,
                  'The API and database are healthy when this authenticated query completes.',
                  'تكون الواجهة وقاعدة البيانات سليمتين عند اكتمال هذا الاستعلام الموثق.',
                )}
              </p>
            </div>
            <button type="button" onClick={() => void refresh()}>
              {localize(language, 'Refresh', 'تحديث')}
            </button>
          </div>
          <DataTable
            columns={localizeColumns(
              language,
              ['Area', 'Healthy', 'Warning', 'Failed'],
              ['المجال', 'سليم', 'تحذير', 'فشل'],
            )}
            emptyLabel=""
            rows={[
              [
                localize(language, 'Notifications', 'الإشعارات'),
                number.format(health.notifications.delivered),
                number.format(health.notifications.total - health.notifications.delivered),
                number.format(health.notifications.failed + health.notifications.deadLetter),
              ],
              [
                localize(language, 'Scanner devices', 'أجهزة المسح'),
                number.format(health.devices.healthy),
                number.format(health.devices.degraded),
                number.format(health.devices.unavailable),
              ],
              [
                localize(language, 'Outbox', 'صندوق الأحداث'),
                '—',
                number.format(health.outbox.pending),
                number.format(health.outbox.failed),
              ],
            ]}
          />
          <p className="empty">
            {localize(language, 'Oldest pending event: ', 'أقدم حدث معلق: ')}
            {date(health.outbox.oldestPendingAt)}
          </p>
        </section>
      </>
    );
  }

  if (kind === 'onboarding') {
    const factLabels: Record<string, readonly [string, string]> = {
      administrator: ['Administrator', 'مدير'],
      organization: ['Organization', 'مؤسسة'],
      location: ['Location', 'موقع'],
      entitlement: ['Package', 'باقة'],
      device: ['Scanner', 'جهاز مسح'],
      readiness: ['Ready', 'جاهزية'],
    };
    return (
      <>
        <p className="lead">
          {localize(
            language,
            'See exactly what each client still needs before it is ready to operate.',
            'اعرف بالضبط ما يحتاجه كل عميل قبل أن يصبح جاهزاً للتشغيل.',
          )}
        </p>
        <section className="onboarding-grid">
          {intelligence.onboarding.map((client) => (
            <article className="card onboarding-card" key={client.tenantId}>
              <div className="section-title">
                <div>
                  <h3>{client.name}</h3>
                  <p>{client.lifecycle}</p>
                </div>
                <strong>{number.format(client.progress)}%</strong>
              </div>
              <div className="progress-track" aria-label={`${client.name} ${client.progress}%`}>
                <span className="progress-fill" style={{ width: `${client.progress}%` }} />
              </div>
              <ul className="fact-list">
                {Object.entries(client.facts).map(([fact, complete]) => (
                  <li className={complete ? 'fact-complete' : 'fact-missing'} key={fact}>
                    <span aria-hidden="true">{complete ? '✓' : '○'}</span>
                    {factLabels[fact]?.[language === 'en' ? 0 : 1] ?? fact}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
        {intelligence.onboarding.length === 0 ? (
          <p className="notice">{localize(language, 'No clients yet.', 'لا يوجد عملاء بعد.')}</p>
        ) : null}
      </>
    );
  }

  if (kind === 'security') {
    const security = intelligence.security;
    return (
      <>
        <p className="lead">
          {localize(
            language,
            'Privacy-safe counts only. No resident, visitor, credential, or incident narrative is exposed here.',
            'أعداد مجمعة تحافظ على الخصوصية فقط، دون عرض بيانات المقيمين أو الزوار أو بيانات الاعتماد أو تفاصيل الحوادث.',
          )}
        </p>
        <div className="metric-grid">
          <Metric
            label={localize(language, 'Open incidents', 'حوادث مفتوحة')}
            value={security.openIncidents}
            tone={security.openIncidents > 0 ? 'warning' : 'healthy'}
          />
          <Metric
            label={localize(language, 'Critical incidents', 'حوادث حرجة')}
            value={security.criticalIncidents}
            tone={security.criticalIncidents > 0 ? 'warning' : 'healthy'}
          />
          <Metric
            label={localize(language, 'Active restrictions', 'قيود نشطة')}
            value={security.activeRestrictions}
          />
          <Metric
            label={localize(language, 'Pending reviews', 'مراجعات معلقة')}
            value={security.pendingReviews}
            tone={security.pendingReviews > 0 ? 'warning' : 'healthy'}
          />
          <Metric
            label={localize(
              language,
              'Denied/failed actions (24h)',
              'إجراءات مرفوضة أو فاشلة (٢٤ ساعة)',
            )}
            value={security.deniedOrFailedActions24h}
          />
          <Metric
            label={localize(language, 'Failed device integrity', 'فشل سلامة الأجهزة')}
            value={security.failedDeviceIntegrity}
            tone={security.failedDeviceIntegrity > 0 ? 'warning' : 'healthy'}
          />
        </div>
      </>
    );
  }

  if (kind === 'finance') {
    const currentMonth = new Date();
    const periodStart = new Date(
      Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth(), 1),
    );
    const periodEnd = new Date(
      Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() + 1, 1),
    );
    return (
      <>
        <p className="lead">
          {localize(
            language,
            'Configure provider-independent pricing and create auditable usage invoices. Amounts entered below are normal currency amounts.',
            'اضبط تسعيراً مستقلاً عن مزود الدفع وأنشئ فواتير استخدام قابلة للتدقيق. القيم أدناه بوحدات العملة العادية.',
          )}
        </p>
        <div className="metric-grid">
          {intelligence.finance.totalsByCurrency.map((total) => (
            <Metric
              key={total.currency}
              label={`${total.currency} ${localize(language, 'monthly recurring', 'إيراد شهري متكرر')}`}
              value={money(total.recurringMinor, total.currency)}
              tone="healthy"
            />
          ))}
          {intelligence.finance.totalsByCurrency.length === 0 ? (
            <Metric label={localize(language, 'Billing profiles', 'ملفات الفوترة')} value="0" />
          ) : null}
        </div>
        <section className="card">
          <h3>{localize(language, 'Client pricing', 'تسعير العميل')}</h3>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void api
                .configureBilling(billing.tenantId, {
                  currency: billing.currency.toUpperCase(),
                  billingCycle: billing.billingCycle,
                  basePriceMinor: Math.round(billing.basePrice * 100),
                  passUnitPriceMinor: Math.round(billing.passPrice * 100),
                  scanUnitPriceMinor: Math.round(billing.scanPrice * 100),
                  taxBasisPoints: Math.round(billing.taxPercent * 100),
                })
                .then(async () => {
                  onMessage(localize(language, 'Billing profile saved.', 'تم حفظ ملف الفوترة.'));
                  await refresh();
                })
                .catch((reason: unknown) =>
                  onMessage(reason instanceof Error ? reason.message : 'BILLING_FAILED'),
                );
            }}
          >
            <label>
              {localize(language, 'Client', 'العميل')}
              <select
                value={billing.tenantId}
                onChange={(event) => setBilling({ ...billing, tenantId: event.target.value })}
                required
              >
                <option value="">{localize(language, 'Select client', 'اختر العميل')}</option>
                {tenants.map((tenant) => (
                  <option value={tenant.id} key={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </label>
            <TextInput
              label={localize(language, 'Currency', 'العملة')}
              value={billing.currency}
              onChange={(currency) => setBilling({ ...billing, currency })}
            />
            <label>
              {localize(language, 'Billing cycle', 'دورة الفوترة')}
              <select
                value={billing.billingCycle}
                onChange={(event) =>
                  setBilling({
                    ...billing,
                    billingCycle: event.target.value as 'monthly' | 'annual',
                  })
                }
              >
                <option value="monthly">{localize(language, 'Monthly', 'شهري')}</option>
                <option value="annual">{localize(language, 'Annual', 'سنوي')}</option>
              </select>
            </label>
            <NumberInput
              label={localize(language, 'Base price', 'السعر الأساسي')}
              value={billing.basePrice}
              onChange={(basePrice) => setBilling({ ...billing, basePrice })}
            />
            <NumberInput
              label={localize(language, 'Price per QR pass', 'سعر تصريح QR')}
              value={billing.passPrice}
              onChange={(passPrice) => setBilling({ ...billing, passPrice })}
            />
            <NumberInput
              label={localize(language, 'Price per scan', 'سعر المسح')}
              value={billing.scanPrice}
              onChange={(scanPrice) => setBilling({ ...billing, scanPrice })}
            />
            <NumberInput
              label={localize(language, 'Tax %', 'الضريبة ٪')}
              value={billing.taxPercent}
              onChange={(taxPercent) => setBilling({ ...billing, taxPercent })}
            />
            <button type="submit">{localize(language, 'Save pricing', 'حفظ التسعير')}</button>
            <button
              type="button"
              className="quiet-action"
              disabled={billing.tenantId === ''}
              onClick={() =>
                void api
                  .createInvoice(billing.tenantId, {
                    periodStart: periodStart.toISOString(),
                    periodEnd: periodEnd.toISOString(),
                    issue: true,
                  })
                  .then(async () => {
                    onMessage(
                      localize(
                        language,
                        'Current-month invoice issued.',
                        'تم إصدار فاتورة الشهر الحالي.',
                      ),
                    );
                    await refresh();
                  })
                  .catch((reason: unknown) =>
                    onMessage(reason instanceof Error ? reason.message : 'INVOICE_FAILED'),
                  )
              }
            >
              {localize(language, 'Issue current month', 'إصدار فاتورة الشهر')}
            </button>
          </form>
        </section>
        <section className="card">
          <h3>{localize(language, 'Invoice history', 'سجل الفواتير')}</h3>
          <DataTable
            columns={localizeColumns(
              language,
              ['Client', 'Period', 'Status', 'Total', 'Due'],
              ['العميل', 'الفترة', 'الحالة', 'الإجمالي', 'الاستحقاق'],
            )}
            emptyLabel={localize(language, 'No invoices yet.', 'لا توجد فواتير بعد.')}
            rows={intelligence.finance.invoices.map((invoice) => [
              invoice.tenantName,
              `${invoice.periodStart} – ${invoice.periodEnd}`,
              invoice.status,
              money(invoice.totalMinor, invoice.currency),
              date(invoice.dueAt),
            ])}
          />
        </section>
      </>
    );
  }

  return (
    <>
      <p className="lead">
        {localize(
          language,
          'Generate privacy-safe aggregate exports now or on a recurring schedule. Recipient addresses are retained for a future approved delivery connector.',
          'أنشئ تقارير مجمعة تحافظ على الخصوصية الآن أو بجدول دوري. تُحفظ عناوين المستلمين لربطها لاحقاً بوسيلة إرسال معتمدة.',
        )}
      </p>
      <section className="card">
        <h3>{localize(language, 'Create report schedule', 'إنشاء جدول تقرير')}</h3>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .createAnalyticsSchedule({
                ...schedule,
                ...(schedule.tenantId === '' ? { tenantId: undefined } : {}),
                recipients: schedule.recipients
                  .split(',')
                  .map((item) => item.trim())
                  .filter(Boolean),
              })
              .then(async () => {
                onMessage(localize(language, 'Report schedule created.', 'تم إنشاء جدول التقرير.'));
                await refresh();
              })
              .catch((reason: unknown) =>
                onMessage(reason instanceof Error ? reason.message : 'SCHEDULE_FAILED'),
              );
          }}
        >
          <TextInput
            label={localize(language, 'Schedule name', 'اسم الجدول')}
            value={schedule.name}
            onChange={(name) => setSchedule({ ...schedule, name })}
          />
          <label>
            {localize(language, 'Client scope', 'نطاق العميل')}
            <select
              value={schedule.tenantId}
              onChange={(event) => setSchedule({ ...schedule, tenantId: event.target.value })}
            >
              <option value="">{localize(language, 'All clients', 'كل العملاء')}</option>
              {tenants.map((tenant) => (
                <option value={tenant.id} key={tenant.id}>
                  {tenant.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {localize(language, 'Cadence', 'التكرار')}
            <select
              value={schedule.cadence}
              onChange={(event) =>
                setSchedule({
                  ...schedule,
                  cadence: event.target.value as 'daily' | 'weekly' | 'monthly',
                })
              }
            >
              <option value="daily">{localize(language, 'Daily', 'يومي')}</option>
              <option value="weekly">{localize(language, 'Weekly', 'أسبوعي')}</option>
              <option value="monthly">{localize(language, 'Monthly', 'شهري')}</option>
            </select>
          </label>
          <label>
            {localize(language, 'Format', 'الصيغة')}
            <select
              value={schedule.format}
              onChange={(event) =>
                setSchedule({ ...schedule, format: event.target.value as 'csv' | 'json' })
              }
            >
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </label>
          <TextInput
            required={false}
            label={localize(language, 'Recipients (comma-separated)', 'المستلمون (بفواصل)')}
            value={schedule.recipients}
            onChange={(recipients) => setSchedule({ ...schedule, recipients })}
          />
          <button type="submit">{localize(language, 'Create schedule', 'إنشاء الجدول')}</button>
          <button
            type="button"
            className="quiet-action"
            onClick={() =>
              void api
                .runAnalyticsExport({
                  ...(schedule.tenantId ? { tenantId: schedule.tenantId } : {}),
                  format: schedule.format,
                })
                .then(async () => {
                  onMessage(
                    localize(
                      language,
                      'Aggregate export queued.',
                      'تمت إضافة التقرير المجمع للطابور.',
                    ),
                  );
                  await refresh();
                })
                .catch((reason: unknown) =>
                  onMessage(reason instanceof Error ? reason.message : 'EXPORT_FAILED'),
                )
            }
          >
            {localize(language, 'Run now', 'تشغيل الآن')}
          </button>
        </form>
      </section>
      <section className="card">
        <h3>{localize(language, 'Schedules', 'الجداول')}</h3>
        <div className="schedule-list">
          {intelligence.schedules.map((item) => (
            <article className="session" key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <p>
                  {item.cadence} · {item.format.toUpperCase()} · {date(item.nextRunAt)}
                </p>
              </div>
              <button
                type="button"
                className={item.status === 'active' ? 'danger' : undefined}
                onClick={() =>
                  void api
                    .setAnalyticsScheduleStatus(
                      item.id,
                      item.status === 'active' ? 'paused' : 'active',
                    )
                    .then(refresh)
                }
              >
                {item.status === 'active'
                  ? localize(language, 'Pause', 'إيقاف مؤقت')
                  : localize(language, 'Activate', 'تفعيل')}
              </button>
            </article>
          ))}
        </div>
        {intelligence.schedules.length === 0 ? (
          <p className="empty">{localize(language, 'No schedules yet.', 'لا توجد جداول بعد.')}</p>
        ) : null}
      </section>
      <section className="card">
        <h3>{localize(language, 'Export history', 'سجل التقارير')}</h3>
        <DataTable
          columns={localizeColumns(
            language,
            ['Requested', 'Period', 'Format', 'Status'],
            ['الطلب', 'الفترة', 'الصيغة', 'الحالة'],
          )}
          emptyLabel={localize(language, 'No export runs yet.', 'لا توجد تقارير منفذة بعد.')}
          rows={intelligence.exportRuns.map((run) => [
            date(run.requestedAt),
            `${date(run.periodStart)} – ${date(run.periodEnd)}`,
            run.format.toUpperCase(),
            run.status,
          ])}
        />
      </section>
    </>
  );
}

function localizeColumns(
  language: Language,
  english: readonly string[],
  arabic: readonly string[],
): readonly string[] {
  return language === 'ar' ? arabic : english;
}

function TrendChart({ analytics, language }: { analytics: PlatformAnalytics; language: Language }) {
  const maximum = Math.max(
    1,
    ...analytics.trend.flatMap((point) => [point.scanAttempts, point.qrPasses]),
  );
  return (
    <section className="card">
      <div className="section-title">
        <div>
          <h3>{language === 'ar' ? 'اتجاه الاستخدام اليومي' : 'Daily usage trend'}</h3>
          <p>
            {language === 'ar'
              ? 'الأزرق للمسح، والأخضر لتصاريح QR.'
              : 'Blue represents scans; green represents QR passes created.'}
          </p>
        </div>
        <div className="chart-legend">
          <span className="legend-scan">{language === 'ar' ? 'المسح' : 'Scans'}</span>
          <span className="legend-pass">{language === 'ar' ? 'التصاريح' : 'QR passes'}</span>
        </div>
      </div>
      <div className="trend-chart" role="img" aria-label="Daily QR pass and scan trend">
        {analytics.trend.map((point) => (
          <div
            className="trend-day"
            key={point.date}
            title={`${point.date}: ${point.scanAttempts}`}
          >
            <div className="trend-bars">
              <span
                className="bar scans"
                style={{ height: `${Math.max(2, (point.scanAttempts / maximum) * 100)}%` }}
              />
              <span
                className="bar passes"
                style={{ height: `${Math.max(2, (point.qrPasses / maximum) * 100)}%` }}
              />
            </div>
            <time>{point.date.slice(5)}</time>
          </div>
        ))}
      </div>
    </section>
  );
}

type Api = ReturnType<typeof createPlatformApi>;

function ClientsWorkspace({
  api,
  language,
  onMessage,
  onRefresh,
  tenants,
}: {
  api: Api;
  language: Language;
  onMessage: (value: string) => void;
  onRefresh: () => Promise<void>;
  tenants: readonly TenantSummary[];
}) {
  const emptyForm = {
    reference: '',
    name: '',
    administratorSubject: '',
    compoundReference: '',
    compoundName: '',
    siteReference: 'main-site',
    siteName: 'Main Site',
    gateReference: 'main-gate',
    gateName: 'Main Gate',
    timezone: 'Africa/Cairo',
  };
  const [form, setForm] = useState(emptyForm);
  return (
    <>
      <section className="card">
        <h3>{language === 'ar' ? 'إضافة عميل' : 'Create client tenant'}</h3>
        <p>
          {language === 'ar'
            ? 'ينشئ مساحة معزولة ومدير عميل أولي. أضف الباقة بعد الإنشاء.'
            : 'Creates the isolated client, its compound, first site and gate, and the initial client administrator in one audited operation.'}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .createTenant({
                reference: form.reference,
                name: form.name,
                administratorSubject: form.administratorSubject,
                compound: {
                  reference: form.compoundReference,
                  name: form.compoundName,
                },
                site: { reference: form.siteReference, name: form.siteName },
                gate: { reference: form.gateReference, name: form.gateName },
                timezone: form.timezone,
              })
              .then(async () => {
                onMessage(
                  localize(
                    language,
                    'Client, compound, site, gate, and initial administrator created.',
                    'تم إنشاء العميل والمجمع والموقع والبوابة والمدير الأولي.',
                  ),
                );
                setForm(emptyForm);
                await onRefresh();
              })
              .catch((error: unknown) =>
                onMessage(
                  error instanceof Error
                    ? error.message
                    : localize(language, 'Client creation failed.', 'فشل إنشاء العميل.'),
                ),
              );
          }}
        >
          <TextInput
            label={language === 'ar' ? 'مرجع العميل' : 'Client reference'}
            onChange={(reference) => setForm((value) => ({ ...value, reference }))}
            placeholder="green-valley"
            value={form.reference}
          />
          <TextInput
            label={language === 'ar' ? 'اسم العميل' : 'Client name'}
            onChange={(name) => setForm((value) => ({ ...value, name }))}
            placeholder="Green Valley Compound"
            value={form.name}
          />
          <TextInput
            label={language === 'ar' ? 'هوية المدير' : 'Administrator identity'}
            onChange={(administratorSubject) =>
              setForm((value) => ({ ...value, administratorSubject }))
            }
            placeholder="client-admin@example.com"
            value={form.administratorSubject}
          />
          <TextInput
            label={localize(language, 'Compound reference', 'مرجع المجمع')}
            onChange={(compoundReference) => setForm((value) => ({ ...value, compoundReference }))}
            placeholder="green-valley"
            value={form.compoundReference}
          />
          <TextInput
            label={localize(language, 'Compound name', 'اسم المجمع')}
            onChange={(compoundName) => setForm((value) => ({ ...value, compoundName }))}
            placeholder="Green Valley Compound"
            value={form.compoundName}
          />
          <TextInput
            label={localize(language, 'Site/building reference', 'مرجع الموقع أو المبنى')}
            onChange={(siteReference) => setForm((value) => ({ ...value, siteReference }))}
            value={form.siteReference}
          />
          <TextInput
            label={localize(language, 'Site/building name', 'اسم الموقع أو المبنى')}
            onChange={(siteName) => setForm((value) => ({ ...value, siteName }))}
            value={form.siteName}
          />
          <TextInput
            label={localize(language, 'Gate reference', 'مرجع البوابة')}
            onChange={(gateReference) => setForm((value) => ({ ...value, gateReference }))}
            value={form.gateReference}
          />
          <TextInput
            label={localize(language, 'Gate name', 'اسم البوابة')}
            onChange={(gateName) => setForm((value) => ({ ...value, gateName }))}
            value={form.gateName}
          />
          <TextInput
            label={localize(language, 'Timezone', 'المنطقة الزمنية')}
            onChange={(timezone) => setForm((value) => ({ ...value, timezone }))}
            value={form.timezone}
          />
          <button type="submit">{language === 'ar' ? 'إنشاء العميل' : 'Create client'}</button>
        </form>
      </section>
      <section className="card">
        <h3>{language === 'ar' ? 'العملاء' : 'Customer accounts'}</h3>
        <DataTable
          columns={
            language === 'ar'
              ? ['العميل', 'المرجع', 'الحالة', 'المعرّف']
              : ['Client', 'Reference', 'State', 'Tenant ID']
          }
          rows={tenants.map((tenant) => [
            tenant.name,
            tenant.reference,
            tenant.lifecycle,
            tenant.id,
          ])}
          emptyLabel={localize(language, 'No clients yet.', 'لا يوجد عملاء بعد.')}
        />
      </section>
    </>
  );
}

function CommercialWorkspace({
  api,
  language,
  onMessage,
  tenantId,
}: {
  api: Api;
  language: Language;
  onMessage: (value: string) => void;
  tenantId: string;
}) {
  const [summary, setSummary] = useState<CommercialSummary>();
  const [preview, setPreview] = useState<ImpactPreview>();
  const [packageForm, setPackageForm] = useState({
    supportTier: 'standard' as 'standard' | 'priority' | 'enterprise',
    providerReference: '',
    passes: 1000,
    devices: 10,
  });
  const [state, setState] = useState<(typeof lifecycleStates)[number]>('limited');
  const [reason, setReason] = useState('commercial-policy-change');
  const [provider, setProvider] = useState({
    status: 'active',
    reference: '',
    graceUntil: '',
  });
  const refresh = useCallback(
    () => api.commercialSummary(tenantId).then(setSummary),
    [api, tenantId],
  );
  useEffect(() => {
    setPreview(undefined);
    void refresh().catch(() => setSummary(undefined));
  }, [refresh]);
  return (
    <>
      {summary === undefined ? (
        <p className="notice">
          {language === 'ar'
            ? 'لم يتم إعداد باقة لهذا العميل بعد.'
            : 'No commercial package is configured yet, or the summary is loading.'}
        </p>
      ) : (
        <div className="metric-grid">
          <Metric
            label={language === 'ar' ? 'أهلية الإصدار' : 'Release eligible'}
            tone={summary.readiness.eligible ? 'healthy' : 'warning'}
            value={summary.readiness.eligible ? 1 : 0}
          />
          <Metric
            label={language === 'ar' ? 'المؤسسات الجاهزة' : 'Ready organizations'}
            value={summary.readiness.readyOrganizations}
          />
          <article className="metric">
            <span>{language === 'ar' ? 'صحة المزود' : 'Provider health'}</span>
            <strong>{summary.subscription?.providerHealth ?? 'unconfigured'}</strong>
          </article>
        </div>
      )}
      <section className="card">
        <h3>{language === 'ar' ? 'الباقة والسعة' : 'Package, modules, and capacity'}</h3>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .configurePackage(tenantId, {
                supportTier: packageForm.supportTier,
                ...(packageForm.providerReference
                  ? { providerReference: packageForm.providerReference }
                  : {}),
                packageLines: [
                  { capability: 'visitor-passes', quantity: packageForm.passes },
                  { capability: 'scanner-devices', quantity: packageForm.devices },
                ],
              })
              .then(async () => {
                onMessage(
                  localize(
                    language,
                    'Package and entitlements applied with an audit record.',
                    'تم تطبيق الباقة وتسجيل العملية.',
                  ),
                );
                await refresh();
              })
              .catch((error: unknown) =>
                onMessage(
                  error instanceof Error
                    ? error.message
                    : localize(language, 'Package update failed.', 'فشل تحديث الباقة.'),
                ),
              );
          }}
        >
          <label>
            {language === 'ar' ? 'فئة الدعم' : 'Support tier'}
            <select
              onChange={(event) =>
                setPackageForm((value) => ({
                  ...value,
                  supportTier: event.target.value as typeof value.supportTier,
                }))
              }
              value={packageForm.supportTier}
            >
              <option value="standard">Standard</option>
              <option value="priority">Priority</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </label>
          <TextInput
            label={language === 'ar' ? 'مرجع الفوترة/المزود' : 'Billing/provider reference'}
            onChange={(providerReference) =>
              setPackageForm((value) => ({ ...value, providerReference }))
            }
            placeholder="optional"
            required={false}
            value={packageForm.providerReference}
          />
          <NumberInput
            label={language === 'ar' ? 'سعة التصاريح' : 'Visitor-pass capacity'}
            onChange={(passes) => setPackageForm((value) => ({ ...value, passes }))}
            value={packageForm.passes}
          />
          <NumberInput
            label={language === 'ar' ? 'سعة أجهزة المسح' : 'Scanner-device capacity'}
            onChange={(devices) => setPackageForm((value) => ({ ...value, devices }))}
            value={packageForm.devices}
          />
          <button type="submit">{language === 'ar' ? 'تطبيق الباقة' : 'Apply package'}</button>
        </form>
        {summary ? (
          <>
            <DataTable
              columns={
                language === 'ar'
                  ? ['الوحدة', 'المستخدم', 'السعة', 'المتبقي']
                  : ['Module', 'Used', 'Capacity', 'Remaining']
              }
              rows={summary.entitlements.map((item) => [
                item.capability,
                String(item.used),
                String(item.quantity),
                String(item.remaining),
              ])}
              emptyLabel={localize(language, 'No entitlements yet.', 'لا توجد وحدات مفعلة بعد.')}
            />
            {summary.readiness.blockers.length > 0 ? (
              <p className="warning-box">
                {language === 'ar' ? 'موانع الإصدار: ' : 'Release blockers: '}
                {summary.readiness.blockers.join(', ')}
              </p>
            ) : null}
          </>
        ) : null}
      </section>
      <section className="card">
        <h3>{language === 'ar' ? 'مزامنة وصحة المزود' : 'Provider sync and degradation'}</h3>
        <p>
          {language === 'ar'
            ? 'سجّل حالة مزود الفوترة ومدة السماح. تعطل المزود لا يغيّر قرارات الدخول.'
            : 'Record billing-provider state and a bounded grace period. Provider failure never rewrites access decisions.'}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .updateProvider(tenantId, {
                status: provider.status,
                ...(provider.reference ? { providerReference: provider.reference } : {}),
                ...(provider.graceUntil
                  ? { graceUntil: new Date(provider.graceUntil).toISOString() }
                  : {}),
              })
              .then(async () => {
                onMessage(
                  localize(
                    language,
                    'Provider state synchronized and audited.',
                    'تمت مزامنة حالة المزود وتسجيلها.',
                  ),
                );
                await refresh();
              })
              .catch(() =>
                onMessage(
                  localize(
                    language,
                    'Provider state update failed. Configure a package first.',
                    'فشل تحديث المزود. قم بإعداد الباقة أولاً.',
                  ),
                ),
              );
          }}
        >
          <label>
            {language === 'ar' ? 'حالة المزود' : 'Provider state'}
            <select
              onChange={(event) =>
                setProvider((value) => ({ ...value, status: event.target.value }))
              }
              value={provider.status}
            >
              {['active', 'grace', 'limited', 'suspended', 'ended'].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <TextInput
            label={language === 'ar' ? 'مرجع المزود' : 'Provider reference'}
            onChange={(reference) => setProvider((value) => ({ ...value, reference }))}
            required={false}
            value={provider.reference}
          />
          <label>
            {language === 'ar' ? 'نهاية مدة السماح' : 'Grace until'}
            <input
              onChange={(event) =>
                setProvider((value) => ({ ...value, graceUntil: event.target.value }))
              }
              type="datetime-local"
              value={provider.graceUntil}
            />
          </label>
          <button type="submit">{language === 'ar' ? 'تسجيل المزامنة' : 'Record sync'}</button>
        </form>
      </section>
      <section className="card">
        <h3>{language === 'ar' ? 'معاينة التأثير' : 'Lifecycle impact preview'}</h3>
        <div className="inline-controls">
          <select onChange={(event) => setState(event.target.value as typeof state)} value={state}>
            {lifecycleStates.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input onChange={(event) => setReason(event.target.value)} value={reason} />
          <button
            onClick={() =>
              void api
                .previewLifecycle(tenantId, state)
                .then(setPreview)
                .catch(() =>
                  onMessage(localize(language, 'Impact preview failed.', 'فشلت معاينة التأثير.')),
                )
            }
            type="button"
          >
            {language === 'ar' ? 'معاينة' : 'Preview impact'}
          </button>
        </div>
        {preview ? (
          <div className="impact" role="status">
            <strong>
              {preview.currentState} → {preview.proposedState}
            </strong>
            <p>{preview.impact}</p>
            <p>
              {language === 'ar'
                ? 'تظل قرارات الدخول السابقة موثوقة وغير معدلة.'
                : 'Existing access decisions remain authoritative and unchanged.'}
            </p>
            <button
              className="danger"
              onClick={() =>
                void api
                  .applyLifecycle(tenantId, state, reason)
                  .then(async () => {
                    onMessage(
                      localize(
                        language,
                        'Lifecycle change applied and audited.',
                        'تم تطبيق تغيير دورة الحياة وتسجيله.',
                      ),
                    );
                    setPreview(undefined);
                    await refresh();
                  })
                  .catch(() =>
                    onMessage(
                      localize(language, 'Lifecycle change failed.', 'فشل تغيير دورة الحياة.'),
                    ),
                  )
              }
              type="button"
            >
              {language === 'ar' ? 'تأكيد التطبيق' : 'Confirm and apply'}
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}

function SupportWorkspace({
  api,
  language,
  onMessage,
  tenantId,
}: {
  api: Api;
  language: Language;
  onMessage: (value: string) => void;
  tenantId: string;
}) {
  const [sessions, setSessions] = useState<readonly SupportSession[]>([]);
  const [form, setForm] = useState({
    purpose: '',
    scope: 'configuration',
    actions: 'view',
    durationMinutes: 30,
  });
  const refresh = useCallback(
    () => api.supportSessions(tenantId).then(setSessions),
    [api, tenantId],
  );
  useEffect(() => {
    void refresh().catch(() => setSessions([]));
  }, [refresh]);
  const active = sessions.find((item) => item.status === 'active');
  return (
    <>
      {active ? <SupportBanner language={language} session={active} /> : null}
      <section className="card">
        <h3>{language === 'ar' ? 'طلب وصول دعم محدد' : 'Request scoped support access'}</h3>
        <p>
          {language === 'ar'
            ? 'لا يمنح دور مالك المنصة وصولاً تلقائياً. يجب أن يوافق مدير العميل.'
            : 'Your platform role never grants tenant access by itself. A client administrator must approve this request.'}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .requestSupport({
                tenantId,
                purpose: form.purpose,
                scope: form.scope.split(',').map((item) => item.trim()),
                allowedActions: form.actions.split(',').map((item) => item.trim()),
                durationMinutes: form.durationMinutes,
              })
              .then(async () => {
                onMessage(
                  localize(
                    language,
                    'Support request sent to the client administrator for approval.',
                    'تم إرسال طلب الدعم إلى مدير العميل للموافقة.',
                  ),
                );
                await refresh();
              })
              .catch((error: unknown) =>
                onMessage(
                  error instanceof Error
                    ? error.message
                    : localize(language, 'Support request failed.', 'فشل طلب الدعم.'),
                ),
              );
          }}
        >
          <TextInput
            label={language === 'ar' ? 'الغرض' : 'Purpose'}
            onChange={(purpose) => setForm((value) => ({ ...value, purpose }))}
            placeholder="Diagnose delivery configuration"
            value={form.purpose}
          />
          <TextInput
            label={language === 'ar' ? 'النطاقات' : 'Scopes (comma separated)'}
            onChange={(scope) => setForm((value) => ({ ...value, scope }))}
            value={form.scope}
          />
          <TextInput
            label={language === 'ar' ? 'الإجراءات' : 'Allowed actions'}
            onChange={(actions) => setForm((value) => ({ ...value, actions }))}
            value={form.actions}
          />
          <NumberInput
            label={language === 'ar' ? 'الدقائق' : 'Duration (minutes)'}
            onChange={(durationMinutes) => setForm((value) => ({ ...value, durationMinutes }))}
            value={form.durationMinutes}
          />
          <button type="submit">{language === 'ar' ? 'إرسال الطلب' : 'Request approval'}</button>
        </form>
      </section>
      <section className="card">
        <h3>{language === 'ar' ? 'جلسات الدعم' : 'Support session history'}</h3>
        <div className="session-list">
          {sessions.map((session) => (
            <article className="session" key={session.id}>
              <div>
                <strong>{session.purpose}</strong>
                <p>
                  {session.status} · {session.scope.join(', ')} ·{' '}
                  {new Date(session.expiresAt).toLocaleString()}
                </p>
              </div>
              {session.status === 'active' ? (
                <div className="row-actions">
                  <button
                    onClick={() =>
                      void api.extendSupport(session.id, 30).then(async () => {
                        onMessage(
                          localize(
                            language,
                            'Extension requested; client reapproval is required.',
                            'تم طلب التمديد ويلزم اعتماد العميل مجدداً.',
                          ),
                        );
                        await refresh();
                      })
                    }
                  >
                    {language === 'ar' ? 'طلب تمديد' : 'Request extension'}
                  </button>
                  <button
                    className="danger"
                    onClick={() =>
                      void api.endSupport(session.id).then(async () => {
                        onMessage(
                          localize(language, 'Support session ended.', 'تم إنهاء جلسة الدعم.'),
                        );
                        await refresh();
                      })
                    }
                  >
                    {language === 'ar' ? 'إنهاء' : 'End now'}
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function SupportBanner({ language, session }: { language: Language; session: SupportSession }) {
  const seconds = Math.max(0, Math.floor((Date.parse(session.expiresAt) - Date.now()) / 1000));
  return (
    <aside
      className="support-banner"
      role="status"
      aria-label={language === 'ar' ? 'جلسة دعم نشطة' : 'Active support session'}
    >
      <strong>{language === 'ar' ? 'جلسة دعم نشطة' : 'Active support session'}</strong>
      <span>
        {session.platformActorId} · {session.purpose} · {seconds}s
      </span>
    </aside>
  );
}

function AuditWorkspace({
  api,
  language,
  tenantId,
}: {
  api: Api;
  language: Language;
  tenantId: string;
}) {
  const [events, setEvents] = useState<readonly AuditEvent[]>([]);
  useEffect(() => {
    void api.audit(tenantId).then(setEvents);
  }, [api, tenantId]);
  return (
    <section className="card">
      <h3>{language === 'ar' ? 'أدلة إجراءات المنصة' : 'Platform action evidence'}</h3>
      <p>
        {language === 'ar'
          ? 'يعرض فقط إجراءات المنصة التجارية والدعم، وليس بيانات العميل التشغيلية.'
          : 'Shows platform commercial and support actions only—not tenant operational data.'}
      </p>
      <DataTable
        columns={
          language === 'ar'
            ? ['الوقت', 'الإجراء', 'المنفذ', 'النتيجة', 'معرف الارتباط']
            : ['Time', 'Action', 'Actor', 'Outcome', 'Correlation']
        }
        rows={events.map((event) => [
          new Date(event.occurredAt).toLocaleString(),
          event.action,
          event.actorId,
          event.outcome,
          event.correlationId,
        ])}
        emptyLabel={localize(language, 'No platform evidence yet.', 'لا توجد أدلة منصة بعد.')}
      />
    </section>
  );
}

function TextInput({
  label,
  onChange,
  placeholder,
  required = true,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  value: string;
}) {
  return (
    <label>
      {label}
      <input
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        value={value}
      />
    </label>
  );
}

function NumberInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <label>
      {label}
      <input
        min="0"
        onChange={(event) => onChange(Number(event.target.value))}
        required
        type="number"
        value={value}
      />
    </label>
  );
}

function DataTable({
  columns,
  emptyLabel,
  rows,
}: {
  columns: readonly string[];
  emptyLabel: string;
  rows: readonly (readonly string[])[];
}) {
  if (rows.length === 0) return <p className="empty">{emptyLabel}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={columns[cellIndex]}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function localize(language: Language, english: string, arabic: string): string {
  return language === 'ar' ? arabic : english;
}

function EmptyClients({ language }: { language: Language }) {
  return (
    <p className="notice">
      {language === 'ar' ? 'أنشئ عميلاً أولاً.' : 'Create a client tenant first.'}
    </p>
  );
}

const root = document.querySelector<HTMLElement>('#root');
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
