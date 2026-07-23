export type ReportingState =
  'ready' | 'empty' | 'stale' | 'partial' | 'exporting' | 'export-failed';
export function reportingDocument(state: ReportingState, language: 'en' | 'ar' = 'en') {
  const rtl = language === 'ar';
  return `<html lang="${language}" dir="${rtl ? 'rtl' : 'ltr'}"><head><title>Operational reports</title></head><body><main>
 <h1>Operational reports</h1><p>Definition v1.0.0 · Freshness · Confidence: ${state}</p>
 <nav aria-label="Report filters"><label>Site<select><option>Gate 1</option></select></label><label>From<input type="date"></label></nav>
 <section><h2>Confirmed entries</h2><p>Movement evidence only</p><button>Drill down evidence</button></section>
 <p role="${state === 'export-failed' ? 'alert' : 'status'}">${state}</p><button>Export CSV</button></main></body></html>`;
}
