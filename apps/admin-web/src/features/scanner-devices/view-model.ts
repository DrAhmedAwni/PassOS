export function scannerDeviceAdminDocument(state: 'inventory' | 'approval' | 'revoked') {
  return `<html lang="en"><body><main><h1>Scanner devices</h1>
    <p role="status">${state === 'inventory' ? 'Health and last seen' : state === 'approval' ? 'Enrollment proof and assignment' : 'Device revoked; local queue preserved'}</p>
    <button>${state === 'approval' ? 'Approve and assign' : 'Review device'}</button>
  </main></body></html>`;
}
