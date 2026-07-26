import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'oidc-client-ts';

import {
  adminAuthConfigured,
  resetAdminAuthentication,
  restoreAdminUser,
  signInAdmin,
  signOutAdmin,
} from './platform/auth.js';
import {
  createAdminApi,
  type AccountSummary,
  type AccessPointSummary,
  type AdminApi,
  type AdminSession,
  type ApprovalSummary,
  type ClientDashboard,
  type DeviceSummary,
  type EnrollmentSummary,
  type OrganizationSummary,
  type PassSummary,
  type SiteSummary,
  type TenantSupportSession,
  isAdminAuthenticationError,
} from './platform/api.js';

type Language = 'ar' | 'en';
type Section = 'overview' | 'people' | 'staff' | 'approvals' | 'activity' | 'support';

export function AdminApp(): React.JSX.Element {
  const [language, setLanguage] = useState<Language>('en');
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [startupError, setStartupError] = useState<string>();
  const [section, setSection] = useState<Section>('overview');
  const membership = session?.memberships.find((candidate) => candidate.roleCode !== 'owner');
  const platformOwner = session?.memberships.some((candidate) => candidate.roleCode === 'owner');
  const api = useMemo(
    () =>
      user === null || membership === undefined
        ? null
        : createAdminApi(user.access_token, membership.tenantId),
    [membership, user],
  );

  useEffect(() => {
    if (!adminAuthConfigured()) {
      setStatus('error');
      return;
    }
    void restoreAdminUser()
      .then(async (restored) => {
        setUser(restored);
        if (restored !== null) setSession(await createAdminApi(restored.access_token).session());
        setStatus('ready');
      })
      .catch(async (error: unknown) => {
        if (isAdminAuthenticationError(error)) {
          await resetAdminAuthentication();
          setUser(null);
          setSession(null);
          setStatus('ready');
          return;
        }
        setStartupError(error instanceof Error ? error.message : 'ADMIN_STARTUP_FAILED');
        setStatus('error');
      });
  }, []);

  if (status === 'loading') return <RuntimeMessage text="Loading PassOS securely…" />;
  if (status === 'error') {
    return (
      <RuntimeMessage
        action={() => void resetAdminAuthentication().then(() => window.location.assign('/'))}
        actionLabel="Clear login session and retry"
        text={`PassOS could not complete sign-in (${startupError ?? 'configuration error'}).`}
      />
    );
  }
  if (user === null || session === null) return <ClientLogin />;
  if (platformOwner) {
    return (
      <RuntimeMessage
        action={() => void resetAdminAuthentication().then(signInAdmin)}
        actionLabel="Sign in with client administrator credentials"
        text="This owner account belongs in the separate PassOS Platform Owner portal."
      />
    );
  }
  if (membership === undefined || api === null) {
    return <RuntimeMessage text="This account has no active client membership." />;
  }

  const labels: Record<Section, readonly [string, string]> = {
    overview: ['Overview', 'نظرة عامة'],
    people: ['Users & staff', 'المستخدمون والموظفون'],
    staff: ['Staff devices', 'أجهزة الموظفين'],
    approvals: ['Visitor approvals', 'موافقات الزوار'],
    activity: ['Access activity', 'نشاط الدخول'],
    support: ['Support access', 'وصول الدعم'],
  };
  return (
    <div className="app-shell" dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language}>
      <aside>
        <div>
          <p className="eyebrow">PASSOS</p>
          <h1>{localize(language, 'Client Control Center', 'مركز تحكم العميل')}</h1>
          <p className="muted">{localize(language, 'Client operations', 'عمليات العميل')}</p>
        </div>
        <nav aria-label="Client Control Center navigation">
          {(Object.keys(labels) as Section[]).map((value) => (
            <button
              className={section === value ? 'nav-active' : ''}
              key={value}
              onClick={() => setSection(value)}
              type="button"
            >
              {labels[value][language === 'en' ? 0 : 1]}
            </button>
          ))}
        </nav>
        <div className="aside-actions">
          <button
            className="quiet"
            onClick={() => setLanguage((value) => (value === 'en' ? 'ar' : 'en'))}
            type="button"
          >
            {language === 'en' ? 'العربية' : 'English'}
          </button>
          <button className="quiet" onClick={() => void signOutAdmin()} type="button">
            {localize(language, 'Sign out', 'تسجيل الخروج')}
          </button>
        </div>
      </aside>
      <main className="workspace">
        <TenantSupportIndicator api={api} language={language} />
        {section === 'overview' ? (
          <ClientOverview api={api} language={language} />
        ) : section === 'people' ? (
          <PeopleWorkspace api={api} language={language} />
        ) : section === 'staff' ? (
          <StaffWorkspace api={api} language={language} />
        ) : section === 'approvals' ? (
          <ApprovalWorkspace api={api} language={language} />
        ) : section === 'activity' ? (
          <ActivityWorkspace api={api} language={language} />
        ) : (
          <TenantSupportWorkspace api={api} language={language} />
        )}
      </main>
    </div>
  );
}

function ApprovalWorkspace({ api, language }: { api: AdminApi; language: Language }) {
  const [approvals, setApprovals] = useState<readonly ApprovalSummary[]>([]);
  const [message, setMessage] = useState<string>();
  const refresh = useCallback(
    () =>
      api
        .approvals()
        .then(setApprovals)
        .catch(() =>
          setMessage(
            localize(language, 'Unable to load visitor approvals.', 'تعذر تحميل موافقات الزوار.'),
          ),
        ),
    [api, language],
  );
  useEffect(() => void refresh(), [refresh]);
  const decide = (approval: ApprovalSummary, outcome: 'approve' | 'reject'): void => {
    const reason =
      outcome === 'approve'
        ? 'Approved by client administrator for the assigned property.'
        : 'Rejected by client administrator.';
    void api
      .decideApproval(approval, outcome, reason)
      .then(async () => {
        setMessage(
          outcome === 'approve'
            ? localize(
                language,
                'Visitor request approved and Pass issued.',
                'تمت الموافقة على طلب الزائر وإصدار التصريح.',
              )
            : localize(language, 'Visitor request rejected.', 'تم رفض طلب الزائر.'),
        );
        await refresh();
      })
      .catch((error: unknown) =>
        setMessage(error instanceof Error ? error.message : 'APPROVAL_FAILED'),
      );
  };
  return (
    <>
      <p className="eyebrow">{localize(language, 'VISITORS', 'الزوار')}</p>
      <h2>{localize(language, 'Visitor approvals', 'موافقات الزوار')}</h2>
      <p className="lead">
        {localize(
          language,
          'Residents create visitor requests in the mobile app. Review only requests for your assigned properties.',
          'ينشئ المقيمون طلبات الزوار من تطبيق الهاتف. راجع فقط الطلبات الخاصة بالعقارات المخصصة لك.',
        )}
      </p>
      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
      <section className="card">
        {approvals.length === 0 ? (
          <p className="empty">
            {localize(
              language,
              'No visitor requests are waiting.',
              'لا توجد طلبات زوار قيد الانتظار.',
            )}
          </p>
        ) : (
          <div className="property-grid">
            {approvals.map((approval) => (
              <article className="property-card" key={approval.id}>
                <h3>{approval.visitorReference}</h3>
                <p>
                  {approval.purpose} · {approval.risk}
                </p>
                <p>
                  {new Date(approval.visitWindow.validFrom).toLocaleString(language)} –{' '}
                  {new Date(approval.visitWindow.validUntil).toLocaleString(language)}
                </p>
                <div className="button-row">
                  <button onClick={() => decide(approval, 'approve')} type="button">
                    {localize(language, 'Approve and issue', 'موافقة وإصدار')}
                  </button>
                  <button
                    className="danger"
                    onClick={() => decide(approval, 'reject')}
                    type="button"
                  >
                    {localize(language, 'Reject', 'رفض')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function ClientLogin() {
  return (
    <main className="centered">
      <div className="login-card">
        <p className="eyebrow">PASSOS CLIENT CONTROL CENTER</p>
        <h1>Manage your users, staff, and visitor-access operations.</h1>
        <p>
          Your PassOS owner creates compounds, buildings, and gates. Client administrators manage
          people and staff inside that assigned structure.
        </p>
        <button onClick={() => void signInAdmin()} type="button">
          Sign in to Client Control Center
        </button>
        <a href="http://localhost:4202">Open the Platform Owner portal</a>
      </div>
    </main>
  );
}

function ClientOverview({ api, language }: { api: AdminApi; language: Language }) {
  const [dashboard, setDashboard] = useState<ClientDashboard>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    void api
      .dashboard()
      .then(setDashboard)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : 'LOAD_FAILED'),
      );
  }, [api]);
  if (error) return <p className="notice">{error}</p>;
  if (!dashboard)
    return (
      <p className="notice">
        {localize(language, 'Loading client overview…', 'جارٍ تحميل ملخص العميل…')}
      </p>
    );
  const metrics = dashboard.metrics;
  return (
    <>
      <p className="eyebrow">{localize(language, 'CLIENT OPERATIONS', 'عمليات العميل')}</p>
      <h2>{dashboard.tenant.name}</h2>
      <p className="lead">
        {localize(
          language,
          'Manage users and staff within the property structure configured by PassOS. Property information below is read-only.',
          'أدر المستخدمين والموظفين داخل هيكل العقار الذي أعدته PassOS. معلومات العقار أدناه للعرض فقط.',
        )}
      </p>
      <div className="metric-grid">
        <Metric label={localize(language, 'Users', 'المستخدمون')} value={metrics.users} />
        <Metric label={localize(language, 'Staff', 'الموظفون')} value={metrics.staff} />
        <Metric
          label={localize(language, 'Approved devices', 'الأجهزة المعتمدة')}
          value={metrics.approvedDevices}
        />
        <Metric
          label={localize(language, 'Active passes', 'التصاريح النشطة')}
          value={metrics.activePasses}
        />
        <Metric
          label={localize(language, 'Scans (30 days)', 'المسح (٣٠ يوماً)')}
          value={metrics.scans30d}
        />
        <Metric
          label={localize(language, 'Confirmed entries', 'الدخول المؤكد')}
          value={metrics.entries30d}
        />
      </div>
      <section className="card">
        <div className="section-heading">
          <div>
            <h3>{localize(language, 'Assigned properties', 'العقارات المخصصة')}</h3>
            <p>
              {localize(
                language,
                'Contact the PassOS owner to change compounds, sites, or gates.',
                'تواصل مع مالك PassOS لتغيير المجمعات أو المواقع أو البوابات.',
              )}
            </p>
          </div>
          <span className="read-only-badge">{localize(language, 'Read only', 'للعرض فقط')}</span>
        </div>
        <PropertyTree dashboard={dashboard} language={language} />
      </section>
      <section className="card">
        <h3>{localize(language, 'Subscription context', 'بيانات الاشتراك')}</h3>
        <DataTable
          columns={localizedColumns(
            language,
            ['Client', 'State', 'Subscription', 'Support tier'],
            ['العميل', 'الحالة', 'الاشتراك', 'مستوى الدعم'],
          )}
          rows={[
            [
              dashboard.tenant.name,
              dashboard.tenant.lifecycle,
              dashboard.tenant.subscriptionStatus,
              dashboard.tenant.supportTier,
            ],
          ]}
          emptyLabel=""
        />
      </section>
    </>
  );
}

function PropertyTree({ dashboard, language }: { dashboard: ClientDashboard; language: Language }) {
  if (dashboard.properties.length === 0) {
    return (
      <p className="empty">
        {localize(language, 'No assigned property is available.', 'لا يوجد عقار مخصص.')}
      </p>
    );
  }
  return (
    <div className="property-grid">
      {dashboard.properties.map((property) => (
        <article className="property-card" key={property.id}>
          <h4>{property.name}</h4>
          <p>
            {property.lifecycle} · {property.readiness}
          </p>
          {property.sites.map((site) => (
            <div className="property-site" key={site.id}>
              <strong>{site.name}</strong>
              <span>{site.accessPoints.map((point) => point.name).join(', ') || '—'}</span>
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}

function PeopleWorkspace({ api, language }: { api: AdminApi; language: Language }) {
  const [organizations, setOrganizations] = useState<readonly OrganizationSummary[]>([]);
  const [sites, setSites] = useState<readonly SiteSummary[]>([]);
  const [accounts, setAccounts] = useState<readonly AccountSummary[]>([]);
  const [message, setMessage] = useState<string>();
  const [form, setForm] = useState({
    accountType: 'user' as 'user' | 'staff',
    displayName: '',
    email: '',
    phone: '',
    oidcSubject: '',
    organizationId: '',
    siteId: '',
  });
  const refresh = useCallback(async () => {
    const [nextOrganizations, nextAccounts] = await Promise.all([
      api.organizations(),
      api.accounts(),
    ]);
    setOrganizations(nextOrganizations);
    setAccounts(nextAccounts);
    setForm((current) => ({
      ...current,
      organizationId: current.organizationId || nextOrganizations[0]?.id || '',
    }));
  }, [api]);
  useEffect(
    () => void refresh().catch(() => setMessage('Unable to load users and staff.')),
    [refresh],
  );
  useEffect(() => {
    if (!form.organizationId) return;
    void api.sites(form.organizationId).then((nextSites) => {
      setSites(nextSites);
      setForm((current) => ({
        ...current,
        siteId: nextSites.some((site) => site.id === current.siteId)
          ? current.siteId
          : nextSites[0]?.id || '',
      }));
    });
  }, [api, form.organizationId]);
  return (
    <>
      <p className="eyebrow">{localize(language, 'PEOPLE', 'الأشخاص')}</p>
      <h2>{localize(language, 'Users and staff accounts', 'حسابات المستخدمين والموظفين')}</h2>
      <p className="lead">
        {localize(
          language,
          'Create a resident who can invite visitors in the mobile app, or staff who can use permission-controlled scanning mode.',
          'أنشئ مقيماً يمكنه دعوة الزوار من تطبيق الهاتف، أو موظفاً يمكنه استخدام وضع المسح المصرح به.',
        )}
      </p>
      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
      <section className="card">
        <h3>{localize(language, 'Add account', 'إضافة حساب')}</h3>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .provisionAccount({
                accountType: form.accountType,
                displayName: form.displayName,
                email: form.email,
                ...(form.phone ? { phone: form.phone } : {}),
                oidcSubject: form.oidcSubject || form.email,
                organizationId: form.organizationId,
                siteIds: [form.siteId],
                ...(form.accountType === 'user' ? { invitationLimit: 100 } : {}),
                reason: 'Provisioned by client administrator for approved operations.',
              })
              .then(async () => {
                setMessage(
                  localize(
                    language,
                    'Account created and scoped.',
                    'تم إنشاء الحساب وتحديد نطاقه.',
                  ),
                );
                setForm((current) => ({
                  ...current,
                  displayName: '',
                  email: '',
                  phone: '',
                  oidcSubject: '',
                }));
                await refresh();
              })
              .catch((reason: unknown) =>
                setMessage(reason instanceof Error ? reason.message : 'ACCOUNT_FAILED'),
              );
          }}
        >
          <label>
            {localize(language, 'Account type', 'نوع الحساب')}
            <select
              value={form.accountType}
              onChange={(event) =>
                setForm({ ...form, accountType: event.target.value as 'user' | 'staff' })
              }
            >
              <option value="user">{localize(language, 'Resident / user', 'مقيم / مستخدم')}</option>
              <option value="staff">{localize(language, 'Scanning staff', 'موظف مسح')}</option>
            </select>
          </label>
          <Input
            label={localize(language, 'Full name', 'الاسم الكامل')}
            value={form.displayName}
            onChange={(displayName) => setForm({ ...form, displayName })}
          />
          <Input
            label={localize(language, 'Email', 'البريد الإلكتروني')}
            type="email"
            value={form.email}
            onChange={(email) => setForm({ ...form, email })}
          />
          <Input
            label={localize(language, 'Phone (optional)', 'الهاتف (اختياري)')}
            required={false}
            value={form.phone}
            onChange={(phone) => setForm({ ...form, phone })}
          />
          <Input
            label={localize(language, 'Login subject (optional)', 'معرف تسجيل الدخول (اختياري)')}
            required={false}
            value={form.oidcSubject}
            onChange={(oidcSubject) => setForm({ ...form, oidcSubject })}
          />
          <ScopeSelect
            label={localize(language, 'Compound', 'المجمع')}
            options={organizations}
            value={form.organizationId}
            onChange={(organizationId) => setForm({ ...form, organizationId })}
          />
          <ScopeSelect
            label={localize(language, 'Site', 'الموقع')}
            options={sites}
            value={form.siteId}
            onChange={(siteId) => setForm({ ...form, siteId })}
          />
          <button type="submit">{localize(language, 'Create account', 'إنشاء الحساب')}</button>
        </form>
      </section>
      <section className="card">
        <h3>{localize(language, 'Account directory', 'دليل الحسابات')}</h3>
        <DataTable
          columns={localizedColumns(
            language,
            ['Login', 'Type', 'State'],
            ['تسجيل الدخول', 'النوع', 'الحالة'],
          )}
          rows={accounts.map((account) => [
            account.oidcSubject,
            account.roles
              .filter((role) => role.lifecycle === 'active')
              .map((role) => role.roleCode)
              .join(', ') || '—',
            account.lifecycle,
          ])}
          emptyLabel={localize(language, 'No accounts yet.', 'لا توجد حسابات بعد.')}
        />
      </section>
    </>
  );
}

function StaffWorkspace({ api, language }: { api: AdminApi; language: Language }) {
  const [enrollments, setEnrollments] = useState<readonly EnrollmentSummary[]>([]);
  const [devices, setDevices] = useState<readonly DeviceSummary[]>([]);
  const [organizations, setOrganizations] = useState<readonly OrganizationSummary[]>([]);
  const [sites, setSites] = useState<readonly SiteSummary[]>([]);
  const [points, setPoints] = useState<readonly AccessPointSummary[]>([]);
  const [accounts, setAccounts] = useState<readonly AccountSummary[]>([]);
  const [code, setCode] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [scope, setScope] = useState({
    organizationId: '',
    siteId: '',
    accessPointId: '',
    operatorId: '',
  });
  const refresh = useCallback(async () => {
    const [nextEnrollments, nextDevices, nextOrganizations, nextAccounts] = await Promise.all([
      api.enrollments(),
      api.devices(),
      api.organizations(),
      api.accounts(),
    ]);
    setEnrollments(nextEnrollments);
    setDevices(nextDevices);
    setOrganizations(nextOrganizations);
    setAccounts(nextAccounts);
    setScope((current) => ({
      ...current,
      organizationId: current.organizationId || nextOrganizations[0]?.id || '',
    }));
  }, [api]);
  useEffect(
    () => void refresh().catch(() => setMessage('Unable to load staff devices.')),
    [refresh],
  );
  useEffect(() => {
    if (!scope.organizationId) return;
    void api.sites(scope.organizationId).then((result) => {
      setSites(result);
      setScope((current) => ({ ...current, siteId: result[0]?.id || '' }));
    });
  }, [api, scope.organizationId]);
  useEffect(() => {
    if (!scope.siteId) return;
    void api.accessPoints(scope.siteId).then((result) => {
      setPoints(result);
      setScope((current) => ({ ...current, accessPointId: result[0]?.id || '' }));
    });
  }, [api, scope.siteId]);
  const pending = enrollments.find((item) => item.status === 'pending');
  const approved = devices.find((item) => item.lifecycle === 'approved');
  const staffAccounts = accounts.filter((account) =>
    account.roles.some((role) => role.roleCode === 'staff' && role.lifecycle === 'active'),
  );
  return (
    <>
      <p className="eyebrow">{localize(language, 'DEVICE TRUST', 'أمان الأجهزة')}</p>
      <h2>
        {localize(language, 'Staff phones and gate assignment', 'هواتف الموظفين وتعيين البوابات')}
      </h2>
      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
      <section className="card">
        <div className="section-heading">
          <div>
            <h3>{localize(language, '1. Enrol a staff phone', '١. تسجيل هاتف موظف')}</h3>
            <p>
              {localize(
                language,
                'The one-time code expires within 15 minutes.',
                'تنتهي صلاحية الرمز خلال ١٥ دقيقة.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              void api
                .issueEnrollment()
                .then((result) => {
                  setCode(result.code);
                  setMessage('Enrollment code created.');
                  return refresh();
                })
                .catch(() => setMessage('Fresh sign-in is required.'))
            }
          >
            {localize(language, 'Create code', 'إنشاء رمز')}
          </button>
        </div>
        {code ? <output className="secret-code">{code}</output> : null}
      </section>
      <section className="card">
        <h3>{localize(language, '2. Approve exact gate scope', '٢. اعتماد نطاق البوابة')}</h3>
        <div className="form-grid">
          <ScopeSelect
            label={localize(language, 'Compound', 'المجمع')}
            options={organizations}
            value={scope.organizationId}
            onChange={(organizationId) => setScope({ ...scope, organizationId })}
          />
          <ScopeSelect
            label={localize(language, 'Site', 'الموقع')}
            options={sites}
            value={scope.siteId}
            onChange={(siteId) => setScope({ ...scope, siteId })}
          />
          <ScopeSelect
            label={localize(language, 'Gate', 'البوابة')}
            options={points}
            value={scope.accessPointId}
            onChange={(accessPointId) => setScope({ ...scope, accessPointId })}
          />
          <button
            disabled={!pending}
            type="button"
            onClick={() =>
              pending &&
              void api
                .approveEnrollment(pending.id, {
                  decision: 'approve',
                  reason: 'Approved by client administrator for assigned gate.',
                  assignment: {
                    organizationId: scope.organizationId,
                    siteId: scope.siteId,
                    accessPointIds: [scope.accessPointId],
                    directions: ['entry', 'exit'],
                  },
                  minimumAppVersion: '0.1.0',
                  offlineEligible: false,
                })
                .then(async () => {
                  setMessage('Device approved.');
                  await refresh();
                })
                .catch(() => setMessage('Device approval failed.'))
            }
          >
            {localize(language, 'Approve waiting phone', 'اعتماد الهاتف المنتظر')}
          </button>
        </div>
      </section>
      <section className="card">
        <h3>{localize(language, '3. Assign staff', '٣. تعيين الموظف')}</h3>
        <div className="form-grid">
          <ScopeSelect
            label={localize(language, 'Staff account', 'حساب الموظف')}
            options={staffAccounts.map((account) => ({
              id: account.id,
              name: account.oidcSubject,
            }))}
            value={scope.operatorId}
            onChange={(operatorId) => setScope({ ...scope, operatorId })}
          />
          <button
            disabled={!approved || !scope.operatorId}
            type="button"
            onClick={() =>
              approved &&
              void api
                .createStaffAssignment({
                  operatorId: scope.operatorId,
                  deviceIds: [approved.id],
                  organizationId: approved.assignment.organizationId,
                  siteId: approved.assignment.siteId,
                  accessPointIds: approved.assignment.accessPointIds,
                  directions: approved.assignment.directions,
                  effectiveAt: new Date().toISOString(),
                  expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60_000).toISOString(),
                })
                .then(() => setMessage('Staff assigned for 30 days.'))
                .catch(() => setMessage('Staff assignment failed.'))
            }
          >
            {localize(language, 'Assign approved phone', 'تعيين الهاتف المعتمد')}
          </button>
        </div>
        <DataTable
          columns={localizedColumns(
            language,
            ['Device', 'State', 'Health', 'Last seen'],
            ['الجهاز', 'الحالة', 'الصحة', 'آخر اتصال'],
          )}
          rows={devices.map((device) => [
            device.id,
            device.lifecycle,
            device.healthState,
            device.lastSeenAt ?? '—',
          ])}
          emptyLabel={localize(language, 'No devices yet.', 'لا توجد أجهزة بعد.')}
        />
      </section>
    </>
  );
}

function ActivityWorkspace({ api, language }: { api: AdminApi; language: Language }) {
  const [dashboard, setDashboard] = useState<ClientDashboard>();
  const [passes, setPasses] = useState<readonly PassSummary[]>([]);
  useEffect(() => {
    void Promise.all([api.dashboard(), api.passes()]).then(([summary, nextPasses]) => {
      setDashboard(summary);
      setPasses(nextPasses);
    });
  }, [api]);
  if (!dashboard)
    return (
      <p className="notice">{localize(language, 'Loading activity…', 'جارٍ تحميل النشاط…')}</p>
    );
  const metric = dashboard.metrics;
  return (
    <>
      <p className="eyebrow">{localize(language, 'ACCESS OVERSIGHT', 'مراقبة الدخول')}</p>
      <h2>{localize(language, 'Pass and scan activity', 'نشاط التصاريح والمسح')}</h2>
      <p className="lead">
        {localize(
          language,
          'Residents create visitor invitations in the Android/iPhone app. This page is read-only operational oversight.',
          'ينشئ السكان دعوات الزوار في تطبيق أندرويد وآيفون. هذه الصفحة للمتابعة التشغيلية فقط.',
        )}
      </p>
      <div className="metric-grid">
        <Metric label={localize(language, 'All passes', 'كل التصاريح')} value={metric.passes} />
        <Metric
          label={localize(language, 'Scans (30 days)', 'المسح (٣٠ يوماً)')}
          value={metric.scans30d}
        />
        <Metric label={localize(language, 'Allowed', 'مسموح')} value={metric.allowScans30d} />
        <Metric label={localize(language, 'Denied', 'مرفوض')} value={metric.denyScans30d} />
        <Metric label={localize(language, 'Entries', 'الدخول')} value={metric.entries30d} />
        <Metric label={localize(language, 'Exits', 'الخروج')} value={metric.exits30d} />
      </div>
      <section className="card">
        <h3>{localize(language, 'Pass status', 'حالة التصاريح')}</h3>
        <DataTable
          columns={localizedColumns(
            language,
            ['Pass ID', 'State', 'Valid from', 'Valid until'],
            ['معرف التصريح', 'الحالة', 'صالح من', 'صالح حتى'],
          )}
          rows={passes.map((pass) => [
            pass.id,
            pass.status,
            new Date(pass.validFrom).toLocaleString(),
            new Date(pass.validUntil).toLocaleString(),
          ])}
          emptyLabel={localize(language, 'No passes yet.', 'لا توجد تصاريح بعد.')}
        />
      </section>
    </>
  );
}

function TenantSupportIndicator({ api, language }: { api: AdminApi; language: Language }) {
  const [active, setActive] = useState<TenantSupportSession>();
  useEffect(() => {
    const refresh = () =>
      void api
        .supportSessions()
        .then((sessions) => setActive(sessions.find((session) => session.status === 'active')))
        .catch(() => setActive(undefined));
    refresh();
    const timer = window.setInterval(refresh, 15_000);
    return () => window.clearInterval(timer);
  }, [api]);
  if (!active) return null;
  return (
    <div className="notice" role="status">
      <strong>{localize(language, 'Active support session: ', 'جلسة دعم نشطة: ')}</strong>
      {active.purpose}
    </div>
  );
}

export function TenantSupportWorkspace({ api, language }: { api: AdminApi; language: Language }) {
  const [sessions, setSessions] = useState<readonly TenantSupportSession[]>([]);
  const [message, setMessage] = useState<string>();
  const refresh = useCallback(() => api.supportSessions().then(setSessions), [api]);
  useEffect(
    () => void refresh().catch(() => setMessage('Unable to load support requests.')),
    [refresh],
  );
  return (
    <>
      <p className="eyebrow">{localize(language, 'PRIVILEGED ACCESS', 'الوصول المميز')}</p>
      <h2>{localize(language, 'Support access approvals', 'موافقات وصول الدعم')}</h2>
      <p className="lead">
        {localize(
          language,
          'The platform owner cannot enter your tenant without your explicit approval. Review purpose, scope, actions, and expiry.',
          'لا يستطيع مالك المنصة دخول مساحة العميل دون موافقتك الصريحة. راجع الغرض والنطاق والإجراءات والانتهاء.',
        )}
      </p>
      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
      <section className="card">
        <h3>{localize(language, 'Requests and session history', 'الطلبات وسجل الجلسات')}</h3>
        {sessions.length === 0 ? (
          <p className="empty">
            {localize(language, 'No support requests.', 'لا توجد طلبات دعم.')}
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {localizedColumns(
                    language,
                    ['Purpose', 'Scope', 'Actions', 'Expires', 'Status', 'Decision'],
                    ['الغرض', 'النطاق', 'الإجراءات', 'الانتهاء', 'الحالة', 'القرار'],
                  ).map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.id}>
                    <td>{session.purpose}</td>
                    <td>{session.scope.join(', ')}</td>
                    <td>{session.allowedActions.join(', ')}</td>
                    <td>{new Date(session.expiresAt).toLocaleString()}</td>
                    <td>{session.status}</td>
                    <td>
                      {session.status === 'requested' ? (
                        <div className="button-row">
                          <button
                            type="button"
                            onClick={() =>
                              void api.approveSupport(session.id).then(async () => {
                                setMessage('Support request approved.');
                                await refresh();
                              })
                            }
                          >
                            {localize(language, 'Approve', 'موافقة')}
                          </button>
                          <button
                            className="danger"
                            type="button"
                            onClick={() =>
                              void api.rejectSupport(session.id).then(async () => {
                                setMessage('Support request rejected.');
                                await refresh();
                              })
                            }
                          >
                            {localize(language, 'Reject', 'رفض')}
                          </button>
                        </div>
                      ) : session.status === 'active' ? (
                        <button
                          className="danger"
                          type="button"
                          onClick={() =>
                            void api.revokeSupport(session.id).then(async () => {
                              setMessage('Support access revoked immediately.');
                              await refresh();
                            })
                          }
                        >
                          {localize(language, 'Revoke now', 'إلغاء فوراً')}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Input({
  label,
  onChange,
  required = true,
  type = 'text',
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  value: string;
}) {
  return (
    <label>
      {label}
      <input
        onChange={(event) => onChange(event.target.value)}
        required={required}
        type={type}
        value={value}
      />
    </label>
  );
}

function ScopeSelect({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: readonly { id: string; name: string }[];
  value: string;
}) {
  return (
    <label>
      {label}
      <select onChange={(event) => onChange(event.target.value)} required value={value}>
        <option value="">—</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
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
              {row.map((value, cell) => (
                <td key={columns[cell]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RuntimeMessage({
  action,
  actionLabel,
  text,
}: {
  action?: () => void;
  actionLabel?: string;
  text: string;
}) {
  return (
    <main className="centered">
      <div>
        <p className="notice" role="alert">
          {text}
        </p>
        {action && actionLabel ? (
          <button onClick={action} type="button">
            {actionLabel}
          </button>
        ) : null}
      </div>
    </main>
  );
}

function localize(language: Language, english: string, arabic: string): string {
  return language === 'ar' ? arabic : english;
}

function localizedColumns(
  language: Language,
  english: readonly string[],
  arabic: readonly string[],
): readonly string[] {
  return language === 'ar' ? arabic : english;
}
