import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export type StaffEnrollmentView =
  | 'unenrolled'
  | 'submitting'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'error';

export function StaffEnrollmentCard({
  language,
  state,
  onSubmit,
  onRefresh,
  onReset,
  readiness,
  onStartShift,
  onEndShift,
  onHandoffShift,
  offlineStatus,
}: {
  language: 'ar' | 'en';
  state: StaffEnrollmentView;
  onSubmit: (code: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onReset: () => Promise<void>;
  readiness: 'waiting-assignment' | 'ready-to-start' | 'shift-active';
  onStartShift: () => Promise<void>;
  onEndShift: () => Promise<void>;
  onHandoffShift: () => Promise<void>;
  offlineStatus: 'disabled' | 'preparing' | 'ready' | 'syncing' | 'failed';
}): React.JSX.Element {
  const arabic = language === 'ar';
  const [code, setCode] = useState('');
  const busy = state === 'submitting';
  const canSubmit = /^[A-Za-z0-9_-]{32}$/.test(code.trim()) && !busy;
  const status = labels[state][language];
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {arabic ? 'تسجيل جهاز الموظف' : 'Staff device enrollment'}
      </Text>
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        {status}
      </Text>
      {state === 'unenrolled' || state === 'error' ? (
        <>
          <TextInput
            accessibilityLabel={
              arabic ? 'رمز تسجيل الجهاز' : 'Device enrollment code'
            }
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={32}
            onChangeText={setCode}
            placeholder={arabic ? 'ألصق رمز التسجيل' : 'Paste enrollment code'}
            style={styles.input}
            value={code}
          />
          <Action
            disabled={!canSubmit}
            label={arabic ? 'تسجيل هذا الجهاز' : 'Enroll this device'}
            onPress={() => void onSubmit(code.trim())}
          />
        </>
      ) : null}
      {state === 'pending' ? (
        <Action
          label={
            arabic ? 'التحقق من موافقة المسؤول' : 'Check administrator approval'
          }
          onPress={() => void onRefresh()}
        />
      ) : null}
      {state === 'approved' ? (
        <>
          <Text style={styles.approved}>
            {readiness === 'shift-active'
              ? arabic
                ? 'الوردية نشطة وأدوات المسح جاهزة.'
                : 'The shift is active and scanner tools are ready.'
              : readiness === 'ready-to-start'
                ? arabic
                  ? 'تم تعيينك لهذا الجهاز ويمكنك بدء الوردية.'
                  : 'You are assigned to this device and can start the shift.'
                : arabic
                  ? 'الجهاز معتمد وينتظر تعيين الموظف من المسؤول.'
                  : 'The device is approved and is waiting for the administrator to assign staff.'}
          </Text>
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            {offlineLabel(offlineStatus, language)}
          </Text>
          {readiness === 'ready-to-start' ? (
            <Action
              label={arabic ? 'بدء الوردية' : 'Start shift'}
              onPress={() => void onStartShift()}
            />
          ) : null}
          {readiness === 'shift-active' ? (
            <>
              <Action
                label={arabic ? 'تسليم الوردية' : 'Hand off shift'}
                onPress={() => void onHandoffShift()}
              />
              <Action
                label={arabic ? 'إنهاء الوردية' : 'End shift'}
                onPress={() => void onEndShift()}
              />
            </>
          ) : null}
        </>
      ) : null}
      {state === 'rejected' || state === 'expired' ? (
        <Action
          label={arabic ? 'استخدام رمز جديد' : 'Use a new code'}
          onPress={() => void onReset()}
        />
      ) : null}
    </View>
  );
}

function Action({
  disabled = false,
  label,
  onPress,
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const labels: Record<StaffEnrollmentView, Record<'ar' | 'en', string>> = {
  unenrolled: {
    ar: 'أدخل الرمز الذي أنشأه مسؤول العميل لهذا الهاتف.',
    en: 'Enter the code created by the client administrator for this phone.',
  },
  submitting: { ar: 'جارٍ تأمين الجهاز…', en: 'Securing this device…' },
  pending: {
    ar: 'تم إرسال الطلب وينتظر موافقة المسؤول.',
    en: 'Enrollment was submitted and is waiting for administrator approval.',
  },
  approved: { ar: 'الجهاز معتمد.', en: 'Device approved.' },
  rejected: {
    ar: 'رفض المسؤول هذا الطلب.',
    en: 'The administrator rejected this request.',
  },
  expired: {
    ar: 'انتهت صلاحية رمز التسجيل.',
    en: 'The enrollment code expired.',
  },
  error: {
    ar: 'تعذر تسجيل الجهاز. تحقق من الرمز والاتصال.',
    en: 'Enrollment failed. Check the code and connection.',
  },
};

function offlineLabel(
  status: 'disabled' | 'preparing' | 'ready' | 'syncing' | 'failed',
  language: 'ar' | 'en',
): string {
  const labels = {
    en: {
      disabled: 'Offline scanning is not enabled for this device.',
      preparing: 'Preparing the protected offline bundle…',
      ready: 'Protected offline recovery is ready.',
      syncing: 'Synchronizing protected offline records…',
      failed: 'Offline recovery is unavailable; scanning remains online-only.',
    },
    ar: {
      disabled: 'المسح دون اتصال غير مفعّل لهذا الجهاز.',
      preparing: 'جارٍ تجهيز حزمة العمل المحمية دون اتصال…',
      ready: 'الاسترداد المحمي دون اتصال جاهز.',
      syncing: 'جارٍ مزامنة سجلات العمل المحمية دون اتصال…',
      failed: 'العمل دون اتصال غير متاح؛ يظل المسح عبر الإنترنت فقط.',
    },
  } as const;
  return labels[language][status];
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D7E5E3',
    borderRadius: 18,
    borderWidth: 1,
    gap: 13,
    marginTop: 16,
    padding: 18,
  },
  title: { color: '#10343D', fontSize: 19, fontWeight: '800' },
  body: { color: '#536E77', fontSize: 14, lineHeight: 21 },
  approved: { color: '#176B4D', fontSize: 15, lineHeight: 22 },
  input: {
    backgroundColor: '#FBFDFC',
    borderColor: '#C4D7D4',
    borderRadius: 11,
    borderWidth: 1,
    color: '#102A43',
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 12,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#087F73',
    borderRadius: 11,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 14,
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
