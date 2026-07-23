export const organizationSetupStates = [
  'loading',
  'empty',
  'ready',
  'invalid',
  'blocked',
  'publishing',
  'published',
  'error',
  'restricted',
] as const;

export type OrganizationSetupState = (typeof organizationSetupStates)[number];
export type OrganizationSetupLanguage = 'ar' | 'en';

const copy = {
  en: {
    title: 'Pilot organization setup',
    context: 'Current context: Cedar Community · Cairo Gate',
    navigation: 'Setup progress',
    steps: ['Organization', 'Locations', 'Relationships', 'Policy', 'Review'],
    state: {
      loading: ['Loading configuration', 'Wait'],
      empty: ['Start with organization details', 'Start setup'],
      ready: ['Configuration is ready to simulate', 'Run simulation'],
      invalid: ['Correct the highlighted configuration fields', 'Review fields'],
      blocked: ['Publication is blocked by two readiness requirements', 'View blockers'],
      publishing: ['Publishing the approved version', 'View progress'],
      published: ['Configuration version published', 'View evidence'],
      error: ['Configuration could not be loaded safely', 'Try again'],
      restricted: ['Your authority does not permit publication', 'Request access'],
    },
  },
  ar: {
    title: 'إعداد جهة التشغيل التجريبية',
    context: 'السياق الحالي: مجتمع سيدار · بوابة القاهرة',
    navigation: 'تقدم الإعداد',
    steps: ['الجهة', 'المواقع', 'العلاقات', 'السياسة', 'المراجعة'],
    state: {
      loading: ['جارٍ تحميل الإعدادات', 'انتظر'],
      empty: ['ابدأ ببيانات الجهة', 'بدء الإعداد'],
      ready: ['الإعدادات جاهزة للمحاكاة', 'تشغيل المحاكاة'],
      invalid: ['صحح حقول الإعدادات المحددة', 'مراجعة الحقول'],
      blocked: ['النشر محظور بسبب متطلبين للجاهزية', 'عرض العوائق'],
      publishing: ['جارٍ نشر النسخة المعتمدة', 'عرض التقدم'],
      published: ['تم نشر نسخة الإعدادات', 'عرض الأدلة'],
      error: ['تعذر تحميل الإعدادات بأمان', 'حاول مرة أخرى'],
      restricted: ['صلاحيتك لا تسمح بالنشر', 'طلب الصلاحية'],
    },
  },
} as const;

export function organizationSetupDocument(
  language: OrganizationSetupLanguage,
  state: OrganizationSetupState,
): string {
  const text = copy[language];
  const [status, action] = text.state[state];
  const direction = language === 'ar' ? 'rtl' : 'ltr';
  return `<!doctype html>
<html lang="${language}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text.title}</title>
  <style>
    body{margin:0;background:#f6f8fb;color:#172033;font:16px/1.5 system-ui,sans-serif}
    main{max-width:72rem;margin:auto;padding:2rem}
    .context{background:#e8f0ff;border:1px solid #315da8;border-radius:.5rem;padding:.75rem}
    nav ol{display:flex;gap:1rem;flex-wrap:wrap;padding-inline-start:1.5rem}
    section{background:#fff;border:1px solid #c5cede;border-radius:.75rem;padding:1.5rem}
    button{min-width:11rem;min-height:44px;padding:.65rem 1rem;color:#fff;background:#164b91;border:2px solid #164b91;border-radius:.5rem;font:inherit}
    button:focus-visible{outline:3px solid #e08b00;outline-offset:3px}
  </style>
</head>
<body>
  <main>
    <h1>${text.title}</h1>
    <p class="context" role="status">${text.context}</p>
    <nav aria-label="${text.navigation}"><ol>${text.steps.map((step) => `<li>${step}</li>`).join('')}</ol></nav>
    <section data-state="${state}" ${state === 'error' ? 'role="alert"' : 'aria-live="polite"'}>
      <h2>${status}</h2>
      <button type="button">${action}</button>
    </section>
  </main>
</body>
</html>`;
}
