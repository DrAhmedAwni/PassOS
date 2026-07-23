import { useEffect, useMemo, useState } from 'react';
import { PrimaryButton, StatusMessage } from '@passos/ui-web';
import QRCode from 'qrcode';

import type { PublicPassLanguage, PublicPassState } from './view-model.js';

export function PublicPass({
  language,
  initialState = 'pending',
}: {
  readonly language: PublicPassLanguage;
  readonly initialState?: PublicPassState;
}): React.JSX.Element {
  const [state, setState] = useState<PublicPassState>(initialState);
  const [acknowledged, setAcknowledged] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>();
  const arabic = language === 'ar';
  const credential = useMemo(() => credentialFromFragment(), []);
  const qrUsable = state === 'active' && credential !== undefined && qrDataUrl !== undefined;

  useEffect(() => {
    let active = true;
    if (state !== 'active' || credential === undefined) {
      setQrDataUrl(undefined);
      return () => {
        active = false;
      };
    }
    void QRCode.toDataURL(credential, {
      errorCorrectionLevel: 'H',
      width: 512,
      margin: 4,
      color: { dark: '#000000ff', light: '#ffffffff' },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [credential, state]);

  return (
    <main dir={arabic ? 'rtl' : 'ltr'} lang={language}>
      <h1>{arabic ? 'تصريح الزائر' : 'Visitor pass'}</h1>
      <p role="note">
        {arabic
          ? 'تعرض هذه الصفحة المعلومات اللازمة لزيارتك فقط.'
          : 'This page shows only information needed for your visit.'}
      </p>
      {state === 'error' || state === 'unavailable' ? (
        <StatusMessage
          icon="!"
          label={arabic ? 'تعذر تحميل التصريح بأمان.' : 'The pass could not be loaded safely.'}
          detail={arabic ? 'حاول مرة أخرى أو تواصل مع المضيف.' : 'Try again or contact your host.'}
          role="alert"
        />
      ) : (
        <article aria-live="polite">
          <h2>{statusLabel(language, state)}</h2>
          <p>{arabic ? 'مرجع التصريح: PASS-42C9A1' : 'Pass reference: PASS-42C9A1'}</p>
          {state === 'acknowledgment' ? (
            <label>
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.currentTarget.checked)}
              />
              {arabic
                ? 'قرأت تعليمات الزيارة وفهمتها'
                : 'I read and understand the visit instructions'}
            </label>
          ) : null}
          {qrUsable ? (
            <figure
              aria-label={arabic ? 'رمز QR للتصريح' : 'Pass QR credential'}
              className={fullscreen ? 'qr qr--fullscreen' : 'qr'}
            >
              <img
                src={qrDataUrl}
                alt=""
                width={512}
                height={512}
                style={{ width: 'min(100%, 512px)', height: 'auto', imageRendering: 'pixelated' }}
              />
              <figcaption>
                {arabic ? 'ارفع سطوع الشاشة عند البوابة' : 'Raise screen brightness at the gate'}
              </figcaption>
            </figure>
          ) : null}
          {state === 'acknowledgment' ? (
            <PrimaryButton disabled={!acknowledged} onClick={() => setState('active')}>
              {arabic ? 'متابعة إلى التصريح' : 'Continue to pass'}
            </PrimaryButton>
          ) : null}
          {qrUsable ? (
            <>
              <PrimaryButton onClick={() => setFullscreen((current) => !current)}>
                {arabic ? 'عرض بملء الشاشة' : 'Show fullscreen'}
              </PrimaryButton>
              <PrimaryButton onClick={() => window.print()}>
                {arabic ? 'طباعة أو حفظ' : 'Print or save'}
              </PrimaryButton>
              <PrimaryButton onClick={() => saveQr(qrDataUrl)}>
                {arabic ? 'حفظ رمز QR' : 'Save QR'}
              </PrimaryButton>
            </>
          ) : (
            <PrimaryButton onClick={() => setState('pending')}>
              {arabic ? 'التحقق من الحالة' : 'Check status'}
            </PrimaryButton>
          )}
        </article>
      )}
    </main>
  );
}

function saveQr(dataUrl: string | undefined): void {
  if (dataUrl === undefined) return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'passos-visitor-credential.png';
  link.rel = 'noopener';
  link.click();
}

function credentialFromFragment(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const value = new URLSearchParams(window.location.hash.slice(1)).get('credential');
  return value !== null && /^[A-Za-z0-9_-]{43}$/u.test(value) ? value : undefined;
}

function statusLabel(language: PublicPassLanguage, state: PublicPassState): string {
  const labels: Record<PublicPassLanguage, Record<PublicPassState, string>> = {
    en: {
      completion: 'Complete required visit details',
      acknowledgment: 'Review visit instructions',
      pending: 'Your pass is being prepared',
      'not-yet-valid': 'Your pass is not valid yet',
      active: 'Your pass is ready',
      expired: 'This pass has expired',
      revoked: 'This pass is no longer available',
      'fully-used': 'This pass has already been used',
      invalid: 'This link is invalid',
      unavailable: 'Your pass is temporarily unavailable',
      'delivery-failed': 'Delivery failed',
      error: 'The pass could not be loaded safely',
    },
    ar: {
      completion: 'أكمل تفاصيل الزيارة المطلوبة',
      acknowledgment: 'راجع تعليمات الزيارة',
      pending: 'جارٍ تجهيز التصريح',
      'not-yet-valid': 'التصريح غير صالح بعد',
      active: 'التصريح جاهز',
      expired: 'انتهت صلاحية التصريح',
      revoked: 'لم يعد التصريح متاحًا',
      'fully-used': 'تم استخدام التصريح بالكامل',
      invalid: 'الرابط غير صالح',
      unavailable: 'التصريح غير متاح مؤقتًا',
      'delivery-failed': 'تعذر إرسال التصريح',
      error: 'تعذر تحميل التصريح بأمان',
    },
  };
  return labels[language][state];
}
