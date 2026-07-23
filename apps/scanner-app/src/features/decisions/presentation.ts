export type DecisionOutcome = 'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';

interface DecisionInput {
  readonly outcome: DecisionOutcome;
  readonly reasonCode: string;
  readonly confirmationRequired: boolean;
}

const semantics = {
  ALLOW: {
    icon: 'check',
    shape: 'circle',
    sound: 'allow-chime',
    haptic: 'success-medium',
    color: '#176B3A',
  },
  DENY: {
    icon: 'x',
    shape: 'octagon',
    sound: 'deny-tone',
    haptic: 'deny-long',
    color: '#9F1D20',
  },
  REVIEW: {
    icon: 'question',
    shape: 'diamond',
    sound: 'review-pulse',
    haptic: 'review-pulse',
    color: '#7A5200',
  },
  WARNING: {
    icon: 'exclamation',
    shape: 'triangle',
    sound: 'warning-double',
    haptic: 'warning-double',
    color: '#8A3F00',
  },
  ERROR: {
    icon: 'wrench',
    shape: 'square',
    sound: 'error-triple',
    haptic: 'error-triple',
    color: '#4A5058',
  },
} as const;

const actions = {
  en: {
    ALLOW: 'Confirm access',
    DENY: 'Scan next pass',
    REVIEW: 'Request supervisor review',
    WARNING: 'Acknowledge warning',
    ERROR: 'Retry safely',
  },
  ar: {
    ALLOW: 'تأكيد الدخول',
    DENY: 'مسح التصريح التالي',
    REVIEW: 'طلب مراجعة المشرف',
    WARNING: 'تأكيد التحذير',
    ERROR: 'إعادة المحاولة بأمان',
  },
} as const;

export function decisionPresentation(input: DecisionInput, locale: 'ar' | 'en') {
  const style = semantics[input.outcome];
  return Object.freeze({
    outcome: input.outcome,
    direction: locale === 'ar' ? ('rtl' as const) : ('ltr' as const),
    ...style,
    safeReasonKey: `scanner.reason.${input.reasonCode}`,
    primaryAction: actions[locale][input.outcome],
    confirmationRequired: input.confirmationRequired,
    visitorData: Object.freeze({}),
  });
}
