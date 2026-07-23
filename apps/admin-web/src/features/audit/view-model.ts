export function auditDocument(masked = true) {
  return `<html lang="en"><body><main><h1>Audit evidence</h1>
 <label>Correlation ID<input></label><p>${masked ? 'Sensitive fields masked' : 'Sensitive view audited'}</p>
 <ol aria-label="Correlation timeline"><li>10:00 · decision recorded</li></ol><button>Search audit</button></main></body></html>`;
}
