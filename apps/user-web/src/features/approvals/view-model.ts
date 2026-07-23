export const approvalWorkspaceStates = [
  'queue',
  'review',
  'deciding',
  'approved',
  'rejected',
  'change-requested',
  'empty',
  'expired',
  'escalated',
  'blocked',
  'error',
  'restricted',
] as const;

export type ApprovalWorkspaceState = (typeof approvalWorkspaceStates)[number];
export type ApprovalLanguage = 'ar' | 'en';

const copy = {
  en: {
    title: 'Visit approvals',
    privacy: 'Only the information needed for this decision is shown.',
    visitor: 'Visitor reference: visitor-42C9A1',
    destination: 'Community entrance · 1 August, 08:00–12:00',
    states: {
      queue: ['Requests waiting for your decision', 'Review request'],
      review: ['Review visit request', 'Record decision'],
      deciding: ['Recording your decision', 'View progress'],
      approved: ['Visit approved', 'Return to queue'],
      rejected: ['Visit rejected', 'Return to queue'],
      'change-requested': ['Changes requested from the host', 'Return to queue'],
      empty: ['No requests need your decision', 'Refresh queue'],
      expired: ['The approval window has expired', 'Return to queue'],
      escalated: ['This request was escalated safely', 'Return to queue'],
      blocked: ['Your current authority cannot decide this request', 'Return to queue'],
      error: ['The request could not be loaded safely', 'Try again'],
      restricted: ['This approval is unavailable in the current context', 'Change context'],
    },
  },
  ar: {
    title: 'موافقات الزيارات',
    privacy: 'تظهر فقط المعلومات اللازمة لاتخاذ هذا القرار.',
    visitor: 'مرجع الزائر: visitor-42C9A1',
    destination: 'مدخل المجتمع · ١ أغسطس، ٠٨:٠٠–١٢:٠٠',
    states: {
      queue: ['طلبات بانتظار قرارك', 'مراجعة الطلب'],
      review: ['مراجعة طلب الزيارة', 'تسجيل القرار'],
      deciding: ['جارٍ تسجيل قرارك', 'عرض التقدم'],
      approved: ['تمت الموافقة على الزيارة', 'العودة إلى القائمة'],
      rejected: ['تم رفض الزيارة', 'العودة إلى القائمة'],
      'change-requested': ['طُلبت تعديلات من المضيف', 'العودة إلى القائمة'],
      empty: ['لا توجد طلبات تحتاج إلى قرارك', 'تحديث القائمة'],
      expired: ['انتهت مدة الموافقة', 'العودة إلى القائمة'],
      escalated: ['تم تصعيد الطلب بأمان', 'العودة إلى القائمة'],
      blocked: ['صلاحيتك الحالية لا تسمح باتخاذ القرار', 'العودة إلى القائمة'],
      error: ['تعذر تحميل الطلب بأمان', 'حاول مرة أخرى'],
      restricted: ['الموافقة غير متاحة في السياق الحالي', 'تغيير السياق'],
    },
  },
} as const;

export function approvalWorkspaceDocument(
  language: ApprovalLanguage,
  state: ApprovalWorkspaceState,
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
    body{margin:0;background:#f5f7fb;color:#172033;font:16px/1.5 system-ui,sans-serif}
    main{max-width:48rem;margin:auto;padding:2rem}
    section{background:#fff;border:1px solid #aebbd0;border-radius:.75rem;padding:1.5rem}
    button{min-height:44px;min-width:11rem;background:#164b91;color:#fff;border:2px solid #164b91;border-radius:.5rem;padding:.65rem 1rem;font:inherit}
    button:focus-visible{outline:3px solid #e08b00;outline-offset:3px}
  </style>
</head>
<body>
  <main>
    <h1>${text.title}</h1>
    <p role="note">${text.privacy}</p>
    <section data-state="${state}" ${state === 'error' || state === 'blocked' ? 'role="alert"' : 'aria-live="polite"'}>
      <h2>${heading}</h2>
      <p data-visitor-reference>${text.visitor}</p>
      <p>${text.destination}</p>
      <button type="button">${action}</button>
    </section>
  </main>
</body>
</html>`;
}
