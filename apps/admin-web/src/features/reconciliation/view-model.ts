export type ReconciliationViewState = 'queue' | 'review' | 'empty' | 'stale' | 'conflict';

export function reconciliationDocument(
  state: ReconciliationViewState,
  language: 'en' | 'ar' = 'en',
): string {
  const rtl = language === 'ar';
  const copy = rtl
    ? {
        queue: 'قائمة التسوية',
        freshness: 'حداثة البيانات',
        review: 'مراجعة الحالة',
        timeline: 'الخط الزمني للأدلة غير القابلة للتغيير',
        impact: 'معاينة التأثير',
        append: 'إضافة تصحيح',
        escalate: 'تصعيد الحالة',
      }
    : {
        queue: 'Reconciliation queue',
        freshness: 'Freshness',
        review: 'Review case',
        timeline: 'Immutable evidence timeline',
        impact: 'Impact preview',
        append: 'Append correction',
        escalate: 'Escalate case',
      };
  if (state === 'empty') {
    return `<html lang="${language}" dir="${rtl ? 'rtl' : 'ltr'}"><body><main><h1>${copy.queue}</h1><p role="status">No open cases</p></main></body></html>`;
  }
  if (state === 'stale' || state === 'conflict') {
    return `<html lang="${language}" dir="${rtl ? 'rtl' : 'ltr'}"><body><main><h1>${copy.queue}</h1><p role="alert">${state === 'stale' ? 'Context changed; refresh preview' : 'Correction conflict requires review'}</p><button>Refresh case</button></main></body></html>`;
  }
  return `<html lang="${language}" dir="${rtl ? 'rtl' : 'ltr'}"><body><main>
    <h1>${copy.queue}</h1><p>${copy.freshness}: 2 minutes</p>
    ${
      state === 'queue'
        ? `<button>${copy.review}</button>`
        : `<section><h2>${copy.timeline}</h2><ol aria-label="${copy.timeline}"><li>Exit evidence · 09:55</li></ol>
           <h2>${copy.impact}</h2><p>Occupancy +1 · confidence reconciled</p>
           <label>Reason<textarea required></textarea></label>
           <button>${copy.append}</button><button>${copy.escalate}</button></section>`
    }
  </main></body></html>`;
}
