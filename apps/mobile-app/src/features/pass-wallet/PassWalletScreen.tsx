import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { usePreventScreenCapture } from 'expo-screen-capture';
import QRCode from 'react-native-qrcode-svg';

import {
  presentPass,
  type MobilePass,
  type PassPresentationState,
} from './pass-wallet';

export type PassWalletScreenProps = {
  language: 'ar' | 'en';
  passes: readonly MobilePass[];
  onAcknowledge?: (pass: MobilePass) => Promise<void>;
  now?: Date;
};

export function PassWalletScreen({
  language,
  passes,
  onAcknowledge,
  now = new Date(),
}: PassWalletScreenProps): React.JSX.Element {
  const [selectedId, setSelectedId] = useState(passes[0]?.id);
  const [fullscreen, setFullscreen] = useState(false);
  const [acknowledgmentState, setAcknowledgmentState] = useState<
    'idle' | 'saving' | 'failed'
  >('idle');
  const selected = passes.find(pass => pass.id === selectedId);
  const presentation = useMemo(
    () => (selected ? presentPass(selected, now) : undefined),
    [now, selected],
  );
  const arabic = language === 'ar';

  if (!selected || !presentation) {
    return (
      <StatusCard
        title={arabic ? 'لا توجد تصاريح' : 'No passes yet'}
        detail={
          arabic
            ? 'افتح رابط دعوة لإضافة تصريح إلى هذا الجهاز.'
            : 'Open an invitation link to add a pass to this device.'
        }
      />
    );
  }

  if (fullscreen && presentation.qrVisible && presentation.credential) {
    return (
      <FullscreenQr
        credential={presentation.credential}
        label={arabic ? 'رمز QR للتصريح' : 'Pass QR credential'}
        closeLabel={arabic ? 'إغلاق' : 'Close'}
        onClose={() => setFullscreen(false)}
      />
    );
  }

  return (
    <View style={styles.container}>
      {passes.length > 1 ? (
        <View accessibilityRole="tablist" style={styles.tabs}>
          {passes.map(pass => (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: pass.id === selectedId }}
              key={pass.id}
              onPress={() => setSelectedId(pass.id)}
              style={styles.tab}
            >
              <Text style={styles.tabText}>{pass.reference}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          {statusLabel(presentation.state, language)}
        </Text>
        <Text style={styles.reference}>{selected.reference}</Text>
        <Text style={styles.detail}>{selected.locationLabel}</Text>
        <Text style={styles.detail}>
          {formatWindow(selected.validFrom, selected.validUntil, language)}
        </Text>
        {presentation.qrVisible && presentation.credential ? (
          <View
            accessibilityLabel={
              arabic ? 'رمز QR للتصريح' : 'Pass QR credential'
            }
            accessibilityRole="image"
            style={styles.qr}
          >
            <QRCode
              backgroundColor="#FFFFFF"
              color="#000000"
              ecl="H"
              quietZone={16}
              size={240}
              value={presentation.credential}
            />
          </View>
        ) : null}
        {presentation.state === 'acknowledgment' && onAcknowledge ? (
          <>
            <Text style={styles.detail}>
              {arabic
                ? 'أكد أنك قرأت تعليمات الزيارة قبل عرض رمز QR.'
                : 'Confirm that you have reviewed the visit instructions before displaying the QR.'}
            </Text>
            <Action
              label={
                acknowledgmentState === 'saving'
                  ? arabic
                    ? 'جارٍ الحفظ…'
                    : 'Saving…'
                  : arabic
                    ? 'قرأت التعليمات'
                    : 'I have reviewed the instructions'
              }
              onPress={() => {
                if (acknowledgmentState === 'saving') return;
                setAcknowledgmentState('saving');
                void onAcknowledge(selected)
                  .then(() => setAcknowledgmentState('idle'))
                  .catch(() => setAcknowledgmentState('failed'));
              }}
            />
            {acknowledgmentState === 'failed' ? (
              <Text accessibilityRole="alert" style={styles.recovery}>
                {arabic
                  ? 'تعذر حفظ التأكيد. حاول مرة أخرى.'
                  : 'The acknowledgment could not be saved. Try again.'}
              </Text>
            ) : null}
          </>
        ) : presentation.qrVisible ? (
          <Action
            label={arabic ? 'عرض بملء الشاشة' : 'Show fullscreen'}
            onPress={() => setFullscreen(true)}
          />
        ) : presentation.state !== 'acknowledgment' ? (
          <Text accessibilityRole="alert" style={styles.recovery}>
            {recoveryLabel(presentation.state, language)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function FullscreenQr({
  credential,
  label,
  closeLabel,
  onClose,
}: {
  credential: string;
  label: string;
  closeLabel: string;
  onClose: () => void;
}): React.JSX.Element {
  usePreventScreenCapture('passos-fullscreen-pass');

  useEffect(() => {
    let previousBrightness: number | undefined;
    void Brightness.getBrightnessAsync()
      .then(value => {
        previousBrightness = value;
        return Brightness.setBrightnessAsync(1);
      })
      .catch(() => undefined);
    return () => {
      void Brightness.restoreSystemBrightnessAsync().catch(() => undefined);
      if (previousBrightness !== undefined) {
        void Brightness.setBrightnessAsync(previousBrightness).catch(
          () => undefined,
        );
      }
    };
  }, []);

  return (
    <View accessibilityViewIsModal style={styles.fullscreen}>
      <View
        accessibilityLabel={label}
        accessibilityRole="image"
        style={styles.fullscreenQr}
      >
        <QRCode
          backgroundColor="#FFFFFF"
          color="#000000"
          ecl="H"
          quietZone={20}
          size={300}
          value={credential}
        />
      </View>
      <Action label={closeLabel} onPress={onClose} />
    </View>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function StatusCard({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.detail}>{detail}</Text>
    </View>
  );
}

function statusLabel(
  state: PassPresentationState,
  language: 'ar' | 'en',
): string {
  const labels: Record<'ar' | 'en', Record<PassPresentationState, string>> = {
    en: {
      pending: 'Your pass is being prepared',
      active: 'Your pass is ready',
      revoked: 'This pass is no longer available',
      'fully-used': 'This pass has already been used',
      invalid: 'This pass is invalid',
      unavailable: 'Your pass is temporarily unavailable',
      'not-yet-valid': 'Your pass is not valid yet',
      expired: 'This pass has expired',
      acknowledgment: 'Review the visit instructions',
    },
    ar: {
      pending: 'جارٍ تجهيز التصريح',
      active: 'التصريح جاهز',
      revoked: 'لم يعد التصريح متاحًا',
      'fully-used': 'تم استخدام التصريح بالكامل',
      invalid: 'التصريح غير صالح',
      unavailable: 'التصريح غير متاح مؤقتًا',
      'not-yet-valid': 'التصريح غير صالح بعد',
      expired: 'انتهت صلاحية التصريح',
      acknowledgment: 'راجع تعليمات الزيارة',
    },
  };
  return labels[language][state];
}

function recoveryLabel(
  state: PassPresentationState,
  language: 'ar' | 'en',
): string {
  if (language === 'ar') {
    return state === 'pending' || state === 'not-yet-valid'
      ? 'تحقق من الحالة والوقت مرة أخرى.'
      : 'تواصل مع المضيف أو حاول مرة أخرى.';
  }
  return state === 'pending' || state === 'not-yet-valid'
    ? 'Check the status and visit time again.'
    : 'Contact your host or try again.';
}

function formatWindow(
  from: string,
  until: string,
  language: 'ar' | 'en',
): string {
  const locale = language === 'ar' ? 'ar-EG' : 'en-GB';
  const format = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return `${format.format(new Date(from))} – ${format.format(new Date(until))}`;
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  tabs: {
    backgroundColor: '#E4EEEC',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    padding: 4,
  },
  tab: {
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 12,
  },
  tabText: { color: '#0B6E69', fontSize: 15, fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D7E5E3',
    borderRadius: 22,
    borderWidth: 1,
    gap: 11,
    padding: 20,
    shadowColor: '#143A43',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.07,
    shadowRadius: 22,
  },
  title: {
    color: '#10343D',
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  reference: {
    alignSelf: 'flex-start',
    backgroundColor: '#E7F6F3',
    borderRadius: 999,
    color: '#087268',
    fontSize: 13,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  detail: { color: '#526E76', fontSize: 15, lineHeight: 23 },
  recovery: { color: '#7C2D12', fontSize: 16, lineHeight: 24 },
  qr: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E1E8E7',
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 8,
    padding: 10,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#087F73',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
    shadowColor: '#075D56',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  fullscreen: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    flex: 1,
    gap: 28,
    justifyContent: 'center',
    padding: 20,
  },
  fullscreenQr: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 12,
  },
});
