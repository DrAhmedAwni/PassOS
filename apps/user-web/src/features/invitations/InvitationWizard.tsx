import { useState } from 'react';
import { PrimaryButton, StatusMessage } from '@passos/ui-web';

import type { InvitationLanguage, InvitationWizardState } from './view-model.js';

const labels = {
  en: {
    title: 'Invite a visitor',
    steps: ['Who', 'When', 'Where', 'Details', 'Review', 'Send'],
    privacy: 'Only information required for this visit will be collected.',
    next: 'Continue',
    retry: 'Retry delivery',
    blocked: 'Your current relationship or scope does not allow this invitation.',
  },
  ar: {
    title: 'دعوة زائر',
    steps: ['من', 'متى', 'أين', 'التفاصيل', 'المراجعة', 'الإرسال'],
    privacy: 'سيتم جمع المعلومات المطلوبة لهذه الزيارة فقط.',
    next: 'متابعة',
    retry: 'إعادة محاولة الإرسال',
    blocked: 'علاقتك أو نطاقك الحالي لا يسمح بهذه الدعوة.',
  },
} as const;

export function InvitationWizard({
  language,
}: {
  readonly language: InvitationLanguage;
}): React.JSX.Element {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<InvitationWizardState>('who');
  const text = labels[language];

  function continueFlow(): void {
    const next = Math.min(step + 1, text.steps.length - 1);
    setStep(next);
    setState((['who', 'when', 'where', 'details', 'review', 'sending'] as const)[next] ?? 'review');
  }

  return (
    <main dir={language === 'ar' ? 'rtl' : 'ltr'} lang={language}>
      <h1>{text.title}</h1>
      <nav aria-label={text.title}>
        <ol>
          {text.steps.map((label, index) => (
            <li key={label} aria-current={index === step ? 'step' : undefined}>
              {label}
            </li>
          ))}
        </ol>
      </nav>
      <p role="note">{text.privacy}</p>
      {state === 'blocked' ? (
        <StatusMessage icon="!" label={text.blocked} role="alert" />
      ) : (
        <section aria-live="polite">
          <h2>{text.steps[step]}</h2>
          {step === 0 ? (
            <>
              <label htmlFor="visitor-name">
                {language === 'ar' ? 'اسم الزائر' : 'Visitor name'}
              </label>
              <input id="visitor-name" autoComplete="name" />
            </>
          ) : null}
          <PrimaryButton onClick={continueFlow}>{text.next}</PrimaryButton>
        </section>
      )}
      {state === 'delivery-failed' ? <PrimaryButton>{text.retry}</PrimaryButton> : null}
    </main>
  );
}
