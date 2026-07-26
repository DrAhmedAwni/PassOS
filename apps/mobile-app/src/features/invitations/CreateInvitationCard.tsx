import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type {
  MobileHostContext,
  MobileInvitationResult,
} from '../../platform/api/mobile-api';

export type CreateInvitationInput = {
  destination: MobileHostContext['destinations'][number];
  visitorName: string;
  visitorEmail?: string;
  visitorPhone?: string;
  purpose: string;
  validFrom: string;
  validUntil: string;
};

export function CreateInvitationCard({
  language,
  context,
  onCreate,
}: {
  language: 'ar' | 'en';
  context: MobileHostContext;
  onCreate: (input: CreateInvitationInput) => Promise<MobileInvitationResult>;
}): React.JSX.Element {
  const arabic = language === 'ar';
  const [destinationIndex, setDestinationIndex] = useState(0);
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [state, setState] = useState<
    'idle' | 'submitting' | 'pending-approval' | 'authorized' | 'failed'
  >('idle');

  useEffect(
    () => setState('idle'),
    [destinationIndex, purpose, visitorEmail, visitorName, visitorPhone],
  );

  const submit = async (): Promise<void> => {
    const destination = context.destinations[destinationIndex];
    if (destination === undefined) return;
    setState('submitting');
    const validFrom = new Date(Date.now() + 5 * 60_000).toISOString();
    const validUntil = new Date(Date.now() + 3 * 60 * 60_000).toISOString();
    try {
      const result = await onCreate({
        destination,
        visitorName: visitorName.trim(),
        ...(visitorEmail.trim()
          ? { visitorEmail: visitorEmail.trim().toLowerCase() }
          : {}),
        ...(visitorPhone.trim() ? { visitorPhone: visitorPhone.trim() } : {}),
        purpose: purpose.trim(),
        validFrom,
        validUntil,
      });
      setState(result.status);
      setVisitorName('');
      setVisitorEmail('');
      setVisitorPhone('');
      setPurpose('');
    } catch {
      setState('failed');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>+</Text>
        </View>
        <View style={styles.headingCopy}>
          <Text accessibilityRole="header" style={styles.title}>
            {arabic ? 'إنشاء تصريح زائر' : 'Create visitor pass'}
          </Text>
          <Text style={styles.detail}>
            {arabic
              ? 'اختر الوجهة وأدخل بيانات الزائر. مدة الزيارة الافتراضية ثلاث ساعات.'
              : 'Choose the destination and enter the visitor details. The default visit window is three hours.'}
          </Text>
        </View>
      </View>
      <View style={styles.destinations}>
        {context.destinations.map((destination, index) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: destinationIndex === index }}
            key={`${destination.siteId}:${destination.accessPointId ?? 'all'}`}
            onPress={() => setDestinationIndex(index)}
            style={[
              styles.destination,
              destinationIndex === index && styles.destinationSelected,
            ]}
          >
            <Text
              style={[
                styles.destinationText,
                destinationIndex === index && styles.destinationTextSelected,
              ]}
            >
              {destination.organizationName} · {destination.siteName}
              {destination.accessPointName
                ? ` · ${destination.accessPointName}`
                : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field
        label={arabic ? 'اسم الزائر' : 'Visitor name'}
        onChangeText={setVisitorName}
        value={visitorName}
      />
      <Field
        keyboardType="email-address"
        label={arabic ? 'البريد الإلكتروني' : 'Email'}
        onChangeText={setVisitorEmail}
        value={visitorEmail}
      />
      <Field
        keyboardType="phone-pad"
        label={
          arabic ? 'الهاتف (مثال ‎+201...)' : 'Phone (for example +201...)'
        }
        onChangeText={setVisitorPhone}
        value={visitorPhone}
      />
      <Field
        label={arabic ? 'سبب الزيارة' : 'Visit purpose'}
        onChangeText={setPurpose}
        value={purpose}
      />
      <Pressable
        accessibilityRole="button"
        disabled={
          state === 'submitting' ||
          visitorName.trim().length < 2 ||
          purpose.trim().length < 2 ||
          (visitorEmail.trim().length === 0 && visitorPhone.trim().length === 0)
        }
        onPress={() => void submit()}
        style={styles.button}
      >
        <Text style={styles.buttonText}>
          {state === 'submitting'
            ? arabic
              ? 'جارٍ الإرسال…'
              : 'Submitting…'
            : arabic
              ? 'إنشاء التصريح'
              : 'Create pass'}
        </Text>
      </Pressable>
      {state === 'pending-approval' || state === 'authorized' ? (
        <Text accessibilityRole="summary" style={styles.success}>
          {state === 'pending-approval'
            ? arabic
              ? 'تم إرسال الطلب للموافقة. سيظهر التصريح بعد اعتماده.'
              : 'Request submitted for approval. The pass will appear after approval.'
            : arabic
              ? 'تم إنشاء التصريح.'
              : 'Pass created.'}
        </Text>
      ) : state === 'failed' ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {arabic
            ? 'تعذر إنشاء التصريح. تحقق من البيانات والاتصال ثم حاول مرة أخرى.'
            : 'The pass could not be created. Check the details and connection, then retry.'}
        </Text>
      ) : null}
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
}): React.JSX.Element {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        style={styles.input}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: '#087F73',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 52,
    shadowColor: '#075D56',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D7E5E3',
    borderRadius: 22,
    borderWidth: 1,
    gap: 15,
    marginBottom: 18,
    padding: 18,
  },
  headingRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 12 },
  headingCopy: { flex: 1 },
  icon: {
    alignItems: 'center',
    backgroundColor: '#DFF5F1',
    borderRadius: 12,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  iconText: { color: '#087F73', fontSize: 25, fontWeight: '600' },
  destination: {
    backgroundColor: '#F5F9F8',
    borderColor: '#D1E0DE',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  destinationSelected: { backgroundColor: '#123F47', borderColor: '#123F47' },
  destinationText: { color: '#3E5961', fontSize: 14, lineHeight: 20 },
  destinationTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  destinations: { gap: 8 },
  detail: { color: '#597079', fontSize: 14, lineHeight: 21, marginTop: 5 },
  error: { color: '#9B2C2C', fontSize: 14, lineHeight: 20 },
  field: { gap: 6 },
  input: {
    backgroundColor: '#FBFDFC',
    borderColor: '#C5D7D5',
    borderRadius: 11,
    borderWidth: 1,
    color: '#102A43',
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 13,
  },
  label: { color: '#38545C', fontSize: 13, fontWeight: '700' },
  success: { color: '#226B45', fontSize: 14, lineHeight: 20 },
  title: {
    color: '#102E38',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
