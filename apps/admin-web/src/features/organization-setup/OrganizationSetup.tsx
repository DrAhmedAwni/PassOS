import { useState } from 'react';
import { PrimaryButton, StatusMessage } from '@passos/ui-web';

import type { OrganizationSetupLanguage, OrganizationSetupState } from './view-model.js';

const labels = {
  en: {
    title: 'Pilot organization setup',
    context: 'Tenant: Cedar · Organization: Cedar Community',
    simulate: 'Simulate changes',
    publish: 'Publish approved version',
    diff: 'Configuration changes',
    blocker: 'Complete security and UAT evidence before publication.',
  },
  ar: {
    title: 'إعداد جهة التشغيل التجريبية',
    context: 'المستأجر: سيدار · الجهة: مجتمع سيدار',
    simulate: 'محاكاة التغييرات',
    publish: 'نشر النسخة المعتمدة',
    diff: 'تغييرات الإعدادات',
    blocker: 'أكمل أدلة الأمان واختبار القبول قبل النشر.',
  },
} as const;

export function OrganizationSetup({
  language,
}: {
  readonly language: OrganizationSetupLanguage;
}): React.JSX.Element {
  const [state, setState] = useState<OrganizationSetupState>('ready');
  const text = labels[language];
  return (
    <main dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language}>
      <h1>{text.title}</h1>
      <p role="status">{text.context}</p>
      <nav aria-label={text.title}>
        <ol>
          <li>1. {language === 'ar' ? 'الجهة' : 'Organization'}</li>
          <li>2. {language === 'ar' ? 'المواقع' : 'Locations'}</li>
          <li>3. {language === 'ar' ? 'السياسة' : 'Policy'}</li>
          <li>4. {language === 'ar' ? 'المراجعة' : 'Review'}</li>
        </ol>
      </nav>
      <section aria-labelledby="configuration-diff">
        <h2 id="configuration-diff">{text.diff}</h2>
        <dl>
          <dt>MFA</dt>
          <dd>{language === 'ar' ? 'مطلوب' : 'Required'}</dd>
          <dt>{language === 'ar' ? 'التدقيق' : 'Audit'}</dt>
          <dd>{language === 'ar' ? 'مفعّل' : 'Enabled'}</dd>
        </dl>
      </section>
      {state === 'blocked' ? <StatusMessage icon="!" label={text.blocker} role="alert" /> : null}
      <PrimaryButton onClick={() => setState('blocked')}>{text.simulate}</PrimaryButton>
      <PrimaryButton disabled={state === 'blocked'}>{text.publish}</PrimaryButton>
    </main>
  );
}
