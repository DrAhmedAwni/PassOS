import { useState } from 'react';
import { PrimaryButton, StatusMessage } from '@passos/ui-web';

import type { ApprovalLanguage, ApprovalWorkspaceState } from './view-model.js';

export function ApprovalWorkspace({
  language,
}: {
  readonly language: ApprovalLanguage;
}): React.JSX.Element {
  const [state, setState] = useState<ApprovalWorkspaceState>('queue');
  const arabic = language === 'ar';
  return (
    <main dir={arabic ? 'rtl' : 'ltr'} lang={language}>
      <h1>{arabic ? 'موافقات الزيارات' : 'Visit approvals'}</h1>
      <p role="note">
        {arabic
          ? 'تظهر فقط المعلومات اللازمة لاتخاذ القرار.'
          : 'Only information needed for the decision is shown.'}
      </p>
      {state === 'blocked' ? (
        <StatusMessage
          icon="!"
          label={
            arabic ? 'لا تسمح صلاحيتك الحالية باتخاذ القرار.' : 'Current authority cannot decide.'
          }
          role="alert"
        />
      ) : (
        <section aria-live="polite">
          <h2>{arabic ? 'طلبات بانتظار قرارك' : 'Requests waiting for your decision'}</h2>
          <p>{arabic ? 'مرجع الزائر: visitor-42C9A1' : 'Visitor reference: visitor-42C9A1'}</p>
          <label htmlFor="approval-reason">{arabic ? 'سبب القرار' : 'Decision reason'}</label>
          <textarea id="approval-reason" required />
          <PrimaryButton onClick={() => setState('approved')}>
            {arabic ? 'موافقة' : 'Approve'}
          </PrimaryButton>
          <PrimaryButton onClick={() => setState('rejected')}>
            {arabic ? 'رفض' : 'Reject'}
          </PrimaryButton>
          <PrimaryButton onClick={() => setState('change-requested')}>
            {arabic ? 'طلب تعديل' : 'Request change'}
          </PrimaryButton>
        </section>
      )}
    </main>
  );
}
