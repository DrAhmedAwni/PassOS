export type PassManagementState =
  'preview' | 'confirm-revoke' | 'reapproval' | 'delivery-failed' | 'success' | 'conflict';

export function passManagementDocument(
  state: PassManagementState,
  language: 'en' | 'ar' = 'en',
): string {
  const rtl = language === 'ar';
  const title = rtl ? 'إدارة التصريح' : 'Manage pass';
  const messages: Record<PassManagementState, string> = {
    preview: 'Impact preview: old QR will stop and a new QR will be delivered.',
    'confirm-revoke': 'This immediately ends future access and cannot be undone.',
    reapproval: 'This change expands access and requires approval.',
    'delivery-failed': 'Access changed safely, but delivery failed.',
    success: 'Pass change completed.',
    conflict: 'The pass changed since preview. Refresh before continuing.',
  };
  const actions: Record<PassManagementState, string> = {
    preview: 'Continue',
    'confirm-revoke': 'Confirm revoke pass',
    reapproval: 'Submit for reapproval',
    'delivery-failed': 'Retry delivery',
    success: 'Done',
    conflict: 'Refresh pass',
  };
  return `<html lang="${language}" dir="${rtl ? 'rtl' : 'ltr'}"><body><main data-state="${state}">
    <h1>${title}</h1><p role="${state === 'conflict' ? 'alert' : 'status'}">${messages[state]}</p>
    ${
      state === 'preview' || state === 'confirm-revoke'
        ? '<label>Reason<textarea required minlength="8"></textarea></label>'
        : ''
    }
    <button>${actions[state]}</button>
  </main></body></html>`;
}
