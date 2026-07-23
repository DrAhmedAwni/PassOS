export const publicPassStates = [
  'completion',
  'acknowledgment',
  'pending',
  'not-yet-valid',
  'active',
  'expired',
  'revoked',
  'fully-used',
  'invalid',
  'unavailable',
  'delivery-failed',
  'error',
] as const;

export type PublicPassState = (typeof publicPassStates)[number];
export type PublicPassLanguage = 'ar' | 'en';

const copy = {
  en: {
    title: 'Visitor pass',
    privacy: 'This page shows only information needed for your visit.',
    reference: 'Pass reference: PASS-42C9A1',
    location: 'Community entrance · 1 August, 08:00–12:00',
    states: {
      completion: ['Complete required visit details', 'Continue'],
      acknowledgment: ['Review visit instructions', 'I understand'],
      pending: ['Your pass is being prepared', 'Check status'],
      'not-yet-valid': ['Your pass is not valid yet', 'View visit time'],
      active: ['Your pass is ready', 'Show QR fullscreen'],
      expired: ['This pass has expired', 'Contact your host'],
      revoked: ['This pass is no longer available', 'Contact your host'],
      'fully-used': ['This pass has already been used', 'Contact your host'],
      invalid: ['This link is invalid', 'Request a new link'],
      unavailable: ['Your pass is temporarily unavailable', 'Try again'],
      'delivery-failed': ['Your pass exists, but delivery failed', 'Resend link'],
      error: ['The pass could not be loaded safely', 'Try again'],
    },
  },
  ar: {
    title: 'تصريح الزائر',
    privacy: 'تعرض هذه الصفحة المعلومات اللازمة لزيارتك فقط.',
    reference: 'مرجع التصريح: PASS-42C9A1',
    location: 'مدخل المجتمع · ١ أغسطس، ٠٨:٠٠–١٢:٠٠',
    states: {
      completion: ['أكمل تفاصيل الزيارة المطلوبة', 'متابعة'],
      acknowledgment: ['راجع تعليمات الزيارة', 'فهمت'],
      pending: ['جارٍ تجهيز التصريح', 'التحقق من الحالة'],
      'not-yet-valid': ['التصريح غير صالح بعد', 'عرض وقت الزيارة'],
      active: ['التصريح جاهز', 'عرض رمز QR بملء الشاشة'],
      expired: ['انتهت صلاحية التصريح', 'تواصل مع المضيف'],
      revoked: ['لم يعد التصريح متاحًا', 'تواصل مع المضيف'],
      'fully-used': ['تم استخدام التصريح بالكامل', 'تواصل مع المضيف'],
      invalid: ['الرابط غير صالح', 'طلب رابط جديد'],
      unavailable: ['التصريح غير متاح مؤقتًا', 'حاول مرة أخرى'],
      'delivery-failed': ['التصريح موجود، لكن تعذر إرساله', 'إعادة إرسال الرابط'],
      error: ['تعذر تحميل التصريح بأمان', 'حاول مرة أخرى'],
    },
  },
} as const;

export function publicPassDocument(language: PublicPassLanguage, state: PublicPassState): string {
  const text = copy[language];
  const [heading, action] = text.states[state];
  const usable = state === 'active';
  return `<!doctype html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text.title}</title>
  <style>
    body{margin:0;background:#f5f7fb;color:#172033;font:16px/1.5 system-ui,sans-serif}
    main{max-width:40rem;margin:auto;padding:1rem}
    article{background:#fff;border:1px solid #aebbd0;border-radius:.75rem;padding:1.25rem}
    .qr{display:${usable ? 'grid' : 'none'};place-items:center;width:256px;height:256px;max-width:100%;margin:1rem auto;background:#fff;border:12px solid #fff}
    .qr-grid{display:block;width:220px;height:220px;background:#fff}
    button{min-height:44px;min-width:12rem;background:#164b91;color:#fff;border:2px solid #164b91;border-radius:.5rem;padding:.65rem 1rem;font:inherit}
    button:focus-visible{outline:3px solid #e08b00;outline-offset:3px}
    @media print{button,.privacy{display:none}.qr{width:45mm;height:45mm}.qr-grid{width:40mm;height:40mm}}
  </style>
</head>
<body>
  <main>
    <h1>${text.title}</h1>
    <p class="privacy" role="note">${text.privacy}</p>
    <article data-state="${state}" ${state === 'error' ? 'role="alert"' : 'aria-live="polite"'}>
      <h2>${heading}</h2>
      <p>${text.reference}</p>
      <p>${text.location}</p>
      ${usable ? `<div class="qr" role="img" aria-label="QR credential">${qrSvg('A'.repeat(43))}</div>` : ''}
      <button type="button">${action}</button>
    </article>
  </main>
</body>
</html>`;
}

function qrSvg(presentation: string): string {
  const code = QRCode.create(presentation, { errorCorrectionLevel: 'H' });
  const margin = 4;
  const viewBoxSize = code.modules.size + margin * 2;
  const modules: string[] = [];
  for (let row = 0; row < code.modules.size; row += 1) {
    for (let column = 0; column < code.modules.size; column += 1) {
      if (code.modules.get(row, column) === 1) {
        modules.push(`<rect x="${column + margin}" y="${row + margin}" width="1" height="1"/>`);
      }
    }
  }
  return `<svg class="qr-grid" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" aria-hidden="true" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${modules.join('')}</g></svg>`;
}
import QRCode from 'qrcode';
