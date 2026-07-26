import { StyleSheet, Text, View } from 'react-native';

import { StaffScanner, type StaffScannerProps } from './scanning/StaffScanner';

export function StaffHome({
  language = 'en',
  onEvaluate,
  onConfirm,
  onIncident,
}: Pick<
  StaffScannerProps,
  'language' | 'onEvaluate' | 'onConfirm' | 'onIncident'
>): React.JSX.Element {
  const arabic = language === 'ar';
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>
          {arabic ? 'وضع الموظف' : 'STAFF MODE'}
        </Text>
        <Text accessibilityRole="header" style={styles.title}>
          {arabic ? 'ماسح مصرح به' : 'Authorized scanner'}
        </Text>
        <Text style={styles.body}>
          {arabic
            ? 'تم التحقق بشكل مستقل من الحساب والصلاحية والتفويض والاستحقاق والجهاز والموظف والتعيين والوردية قبل فتح هذا الوضع.'
            : 'Account, permission, authority, entitlement, device, operator, assignment, and shift were independently revalidated before this mode opened.'}
        </Text>
      </View>
      <StaffScanner
        language={language}
        onConfirm={onConfirm}
        onEvaluate={onEvaluate}
        onIncident={onIncident}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  card: {
    backgroundColor: '#123F47',
    borderColor: '#1B535B',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  eyebrow: {
    color: '#7DD8CC',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: { color: '#FFFFFF', fontSize: 23, fontWeight: '800', marginTop: 8 },
  body: { color: '#C4D9DC', fontSize: 15, lineHeight: 23, marginTop: 8 },
});
