export const invitationWizardStates = [
  'who',
  'when',
  'where',
  'details',
  'review',
  'sending',
  'sent',
  'pending-approval',
  'blocked',
  'invalid',
  'delivery-failed',
  'error',
  'restricted',
] as const;

export type InvitationWizardState = (typeof invitationWizardStates)[number];
export type InvitationLanguage = 'ar' | 'en';

const copy = {
  en: {
    title: 'Invite a visitor',
    progress: 'Invitation steps',
    steps: ['Who', 'When', 'Where', 'Details', 'Review', 'Send'],
    private: 'Visitor contact: ••••@example.test',
    states: {
      who: ['Who is visiting?', 'Continue'],
      when: ['When will they visit?', 'Continue'],
      where: ['Where may they enter?', 'Continue'],
      details: ['Add only necessary details', 'Continue'],
      review: ['Review privacy, approval, and visit details', 'Send invitation'],
      sending: ['Sending the invitation', 'View progress'],
      sent: ['Invitation created', 'View invitation'],
      'pending-approval': ['Invitation is waiting for approval', 'View status'],
      blocked: ['Your current relationship cannot create this invitation', 'Review eligibility'],
      invalid: ['Correct the highlighted visit details', 'Review fields'],
      'delivery-failed': ['Invitation exists, but delivery failed', 'Retry delivery'],
      error: ['The invitation could not be loaded safely', 'Try again'],
      restricted: ['This action is unavailable in the current context', 'Change context'],
    },
  },
  ar: {
    title: 'دعوة زائر',
    progress: 'خطوات الدعوة',
    steps: ['من', 'متى', 'أين', 'التفاصيل', 'المراجعة', 'الإرسال'],
    private: 'بيانات تواصل الزائر: ••••@example.test',
    states: {
      who: ['من هو الزائر؟', 'متابعة'],
      when: ['متى ستكون الزيارة؟', 'متابعة'],
      where: ['من أين يمكنه الدخول؟', 'متابعة'],
      details: ['أضف التفاصيل الضرورية فقط', 'متابعة'],
      review: ['راجع الخصوصية والموافقة وتفاصيل الزيارة', 'إرسال الدعوة'],
      sending: ['جارٍ إرسال الدعوة', 'عرض التقدم'],
      sent: ['تم إنشاء الدعوة', 'عرض الدعوة'],
      'pending-approval': ['الدعوة بانتظار الموافقة', 'عرض الحالة'],
      blocked: ['علاقتك الحالية لا تسمح بإنشاء هذه الدعوة', 'مراجعة الأهلية'],
      invalid: ['صحح تفاصيل الزيارة المحددة', 'مراجعة الحقول'],
      'delivery-failed': ['الدعوة موجودة، لكن تعذر إرسالها', 'إعادة محاولة الإرسال'],
      error: ['تعذر تحميل الدعوة بأمان', 'حاول مرة أخرى'],
      restricted: ['الإجراء غير متاح في السياق الحالي', 'تغيير السياق'],
    },
  },
} as const;

export function invitationWizardDocument(
  language: InvitationLanguage,
  state: InvitationWizardState,
): string {
  const text = copy[language];
  const [heading, action] = text.states[state];
  return `<!doctype html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text.title}</title>
  <style>
    body{margin:0;background:#f7f8fa;color:#172033;font:16px/1.5 system-ui,sans-serif}
    main{max-width:52rem;margin:auto;padding:2rem}
    nav ol{display:flex;gap:.75rem;flex-wrap:wrap;padding-inline-start:1.5rem}
    section{background:#fff;border:1px solid #bec8d8;border-radius:.75rem;padding:1.5rem}
    button{min-height:44px;min-width:11rem;background:#164b91;color:#fff;border:2px solid #164b91;border-radius:.5rem;padding:.65rem 1rem;font:inherit}
    button:focus-visible{outline:3px solid #e08b00;outline-offset:3px}
  </style>
</head>
<body>
  <main>
    <h1>${text.title}</h1>
    <nav aria-label="${text.progress}"><ol>${text.steps.map((step) => `<li>${step}</li>`).join('')}</ol></nav>
    <section data-state="${state}" ${state === 'error' ? 'role="alert"' : 'aria-live="polite"'}>
      <h2>${heading}</h2>
      <p data-private>${text.private}</p>
      <button type="button">${action}</button>
    </section>
  </main>
</body>
</html>`;
}
