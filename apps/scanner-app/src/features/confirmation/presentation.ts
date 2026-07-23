const copy = {
  en: {
    entry: {
      heading: 'Confirm entry',
      consequence: 'This records a confirmed Entry Movement and updates occupancy.',
      primaryAction: 'Confirm entry',
    },
    exit: {
      heading: 'Confirm exit',
      consequence: 'This records a confirmed Exit Movement and updates occupancy.',
      primaryAction: 'Confirm exit',
    },
    cancelAction: 'Did not enter / Cancel',
  },
  ar: {
    entry: {
      heading: 'تأكيد الدخول',
      consequence: 'يسجل هذا الإجراء حركة دخول مؤكدة ويحدث الإشغال.',
      primaryAction: 'تأكيد الدخول',
    },
    exit: {
      heading: 'تأكيد الخروج',
      consequence: 'يسجل هذا الإجراء حركة خروج مؤكدة ويحدث الإشغال.',
      primaryAction: 'تأكيد الخروج',
    },
    cancelAction: 'لم يدخل / إلغاء',
  },
} as const;

export function confirmationPresentation(direction: 'entry' | 'exit', locale: 'ar' | 'en') {
  const selected = copy[locale][direction];
  return Object.freeze({
    action: direction === 'entry' ? ('ENTRY' as const) : ('EXIT' as const),
    direction: locale === 'ar' ? ('rtl' as const) : ('ltr' as const),
    ...selected,
    cancelAction: copy[locale].cancelAction,
    accessibilityLabel: `${selected.heading}. ${selected.consequence}`,
    minimumTouchTarget: 48,
  });
}
