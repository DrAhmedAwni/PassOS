export type PassDeliveryLocale = 'ar' | 'en';

export const passDeliveryTemplates = Object.freeze({
  en: Object.freeze({
    version: 'pass-delivery-v1',
    subject: 'Your visitor pass is ready',
    text: 'Open your secure visitor pass link. Do not forward this link.',
    action: 'Open visitor pass',
  }),
  ar: Object.freeze({
    version: 'pass-delivery-v1',
    subject: 'تصريح الزائر جاهز',
    text: 'افتح رابط تصريح الزائر الآمن. لا تقم بإعادة توجيه هذا الرابط.',
    action: 'فتح تصريح الزائر',
  }),
});

export function passDeliveryTemplate(locale: PassDeliveryLocale) {
  return passDeliveryTemplates[locale];
}
