import { PrimaryButton, StatusMessage } from '@passos/ui-web';

export function ApprovalWorkspace({
  language,
  unavailable = false,
}: {
  readonly language: 'ar' | 'en';
  readonly unavailable?: boolean;
}): React.JSX.Element {
  const arabic = language === 'ar';
  return (
    <main dir={arabic ? 'rtl' : 'ltr'} lang={language}>
      <h1>{arabic ? 'قائمة موافقات المؤسسة' : 'Organization approval queue'}</h1>
      {unavailable ? (
        <StatusMessage
          icon="!"
          label={arabic ? 'الطلب غير متاح في هذا النطاق.' : 'Request unavailable in this scope.'}
          role="alert"
        />
      ) : (
        <section aria-live="polite">
          <h2>{arabic ? 'مراجعة طلب الزيارة' : 'Review visit request'}</h2>
          <p>{arabic ? 'مرجع الزائر: visitor-42C9A1' : 'Visitor reference: visitor-42C9A1'}</p>
          <PrimaryButton>{arabic ? 'تسجيل القرار' : 'Record decision'}</PrimaryButton>
        </section>
      )}
    </main>
  );
}
