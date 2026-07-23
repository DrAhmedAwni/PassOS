export function exceptionAdminDocument(state: 'queue' | 'review' | 'override' | 'incident') {
  return `<html lang="en"><body><main><h1>Access exceptions</h1>
    <p role="status">${state === 'queue' ? 'Supervisor review queue' : state === 'review' ? 'Minimum-data evidence and authority' : state === 'override' ? 'Impact, reason, approval, and expiry' : 'Incident escalation evidence'}</p>
    <button>${state === 'override' ? 'Approve bounded override' : 'Review item'}</button>
  </main></body></html>`;
}
