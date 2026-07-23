export interface TenantGovernanceView {
  tenantName: string;
  accountReference: string;
  packageName: string;
  entitlements: readonly { capability: string; used: number; capacity: number }[];
  lifecycle: 'active' | 'limited' | 'suspended' | 'offboarding';
  providerHealth: 'healthy' | 'degraded';
  releaseEligible: boolean;
}

export function TenantGovernanceWorkspace({
  tenant,
  locale = 'en',
}: {
  tenant: TenantGovernanceView;
  locale?: 'en' | 'ar';
}) {
  const ar = locale === 'ar';
  return (
    <section aria-labelledby="tenant-governance-title" dir={ar ? 'rtl' : 'ltr'}>
      <h2 id="tenant-governance-title">{ar ? 'حوكمة العميل' : 'Customer governance'}</h2>
      <p>
        {tenant.tenantName} · {tenant.accountReference} · {tenant.packageName}
      </p>
      <p role="status">
        {ar ? 'الحالة' : 'Lifecycle'}: {tenant.lifecycle}; {ar ? 'صحة المزود' : 'Provider health'}:{' '}
        {tenant.providerHealth}
      </p>
      <table>
        <caption>{ar ? 'الاستخدام والاستحقاق' : 'Usage and entitlements'}</caption>
        <thead>
          <tr>
            <th>{ar ? 'القدرة' : 'Capability'}</th>
            <th>{ar ? 'الاستخدام' : 'Usage'}</th>
            <th>{ar ? 'السعة' : 'Capacity'}</th>
          </tr>
        </thead>
        <tbody>
          {tenant.entitlements.map((item) => (
            <tr key={item.capability}>
              <th>{item.capability}</th>
              <td>{item.used}</td>
              <td>{item.capacity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <fieldset>
        <legend>{ar ? 'معاينة التأثير' : 'Impact preview'}</legend>
        <p>
          {ar
            ? 'القيود التجارية تمنع العمليات الجديدة فقط ولا تغير قرارات الدخول.'
            : 'Commercial limitation blocks new paid operations only; it never rewrites access decisions.'}
        </p>
        <button type="button">{ar ? 'تطبيق القيد' : 'Apply limitation'}</button>
        <button type="button">{ar ? 'بدء إيقاف الخدمة' : 'Start offboarding'}</button>
      </fieldset>
    </section>
  );
}
