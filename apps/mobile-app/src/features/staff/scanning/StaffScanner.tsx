import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  captureStaffQr,
  clearStaffDecision,
  receiveStaffDecision,
  type StaffDecisionOutcome,
  type StaffScanState,
} from './staff-scan';

export type StaffScannerProps = {
  language?: 'ar' | 'en';
  onEvaluate: (
    presentation: string,
    attemptId: string,
  ) => Promise<{
    decisionId: string;
    outcome: StaffDecisionOutcome;
    reasonCode: string;
    confirmationRequired: boolean;
  }>;
  onConfirm: (
    decisionId: string,
    action: 'confirm' | 'cancel',
  ) => Promise<{ reasonCode: string }>;
  onIncident: (
    decisionId: string,
    reasonCode: string,
  ) => Promise<{ incidentId: string }>;
};

export function StaffScanner({
  language = 'en',
  onEvaluate,
  onConfirm,
  onIncident,
}: StaffScannerProps): React.JSX.Element {
  const arabic = language === 'ar';
  const [permission, requestPermission] = useCameraPermissions();
  const [state, setState] = useState<StaffScanState>(
    permission?.granted === true
      ? { status: 'ready' }
      : { status: 'permission-required' },
  );
  const [confirming, setConfirming] = useState(false);
  const [incidentState, setIncidentState] = useState<
    'idle' | 'saving' | 'saved' | 'failed'
  >('idle');

  useEffect(() => {
    if (
      permission?.granted === true &&
      state.status === 'permission-required'
    ) {
      setState({ status: 'ready' });
    }
  }, [permission?.granted, state.status]);

  useEffect(() => {
    if (!('clearAt' in state)) return;
    const timeout = setTimeout(
      () => setState(current => clearStaffDecision(current)),
      5_000,
    );
    return () => clearTimeout(timeout);
  }, [state]);

  const scan = async ({ data }: BarcodeScanningResult) => {
    const attemptId = randomUUID();
    const evaluating = captureStaffQr(state, data, attemptId);
    setState(evaluating);
    if (evaluating.status !== 'evaluating') return;
    try {
      setState(
        receiveStaffDecision(evaluating, await onEvaluate(data, attemptId)),
      );
    } catch {
      setState({
        status: 'error',
        reasonCode: 'SCAN_SERVICE_UNAVAILABLE',
        clearAt: Date.now() + 5_000,
      });
    }
  };

  if (permission?.granted !== true) {
    return (
      <View style={styles.card}>
        <Text accessibilityRole="alert" style={styles.title}>
          {arabic
            ? 'إذن الكاميرا مطلوب فقط لوضع الموظف المصرح به.'
            : 'Camera permission is required only for authorized Staff mode.'}
        </Text>
        <Action
          label={arabic ? 'السماح بالكاميرا' : 'Allow camera'}
          onPress={() => void requestPermission()}
        />
      </View>
    );
  }

  if (state.status === 'decision' || state.status === 'error') {
    return (
      <View accessibilityLiveRegion="assertive" style={styles.card}>
        <Text accessibilityRole="header" style={styles.outcome}>
          {state.status === 'decision' ? state.outcome : 'ERROR'}
        </Text>
        <Text style={styles.reason}>{state.reasonCode}</Text>
        {state.status === 'decision' && state.confirmationRequired ? (
          <View style={styles.confirmationActions}>
            <Action
              disabled={confirming}
              label={arabic ? 'تأكيد الحركة' : 'Confirm movement'}
              onPress={() => {
                setConfirming(true);
                void onConfirm(state.decisionId, 'confirm')
                  .then(result => {
                    setState({
                      ...state,
                      confirmationRequired: false,
                      reasonCode: result.reasonCode,
                      clearAt: Date.now() + 5_000,
                    });
                  })
                  .catch(() =>
                    setState({
                      status: 'error',
                      reasonCode: 'CONFIRMATION_FAILED',
                      clearAt: Date.now() + 5_000,
                    }),
                  )
                  .finally(() => setConfirming(false));
              }}
            />
            <Action
              disabled={confirming}
              label={arabic ? 'إلغاء' : 'Cancel'}
              onPress={() => {
                setConfirming(true);
                void onConfirm(state.decisionId, 'cancel')
                  .then(result => {
                    setState({
                      ...state,
                      confirmationRequired: false,
                      reasonCode: result.reasonCode,
                      clearAt: Date.now() + 5_000,
                    });
                  })
                  .catch(() =>
                    setState({
                      status: 'error',
                      reasonCode: 'CONFIRMATION_FAILED',
                      clearAt: Date.now() + 5_000,
                    }),
                  )
                  .finally(() => setConfirming(false));
              }}
            />
          </View>
        ) : null}
        {state.status === 'decision' &&
        ['REVIEW', 'WARNING', 'ERROR'].includes(state.outcome) ? (
          <Action
            disabled={incidentState === 'saving' || incidentState === 'saved'}
            label={
              incidentState === 'saved'
                ? arabic
                  ? 'تم حفظ البلاغ'
                  : 'Incident saved'
                : incidentState === 'failed'
                  ? arabic
                    ? 'إعادة محاولة حفظ البلاغ'
                    : 'Retry incident'
                  : arabic
                    ? 'حفظ بلاغ'
                    : 'Save incident'
            }
            onPress={() => {
              setIncidentState('saving');
              void onIncident(state.decisionId, state.reasonCode)
                .then(() => setIncidentState('saved'))
                .catch(() => setIncidentState('failed'));
            }}
          />
        ) : null}
        <Action
          label={arabic ? 'مسح الآن' : 'Clear now'}
          onPress={() => setState({ status: 'ready' })}
        />
      </View>
    );
  }

  return (
    <View style={styles.cameraFrame}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={
          state.status === 'ready' ? result => void scan(result) : undefined
        }
        style={StyleSheet.absoluteFill}
      />
      <Text accessibilityLiveRegion="polite" style={styles.overlay}>
        {state.status === 'evaluating'
          ? arabic
            ? 'جارٍ فحص التصريح…'
            : 'Checking pass…'
          : arabic
            ? 'ضع رمز QR داخل الإطار'
            : 'Align QR inside the frame'}
      </Text>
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
      style={styles.button}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cameraFrame: { borderRadius: 16, height: 420, overflow: 'hidden' },
  overlay: {
    alignSelf: 'center',
    backgroundColor: '#102A43DD',
    bottom: 20,
    color: '#FFFFFF',
    fontSize: 16,
    padding: 12,
    position: 'absolute',
  },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, gap: 16, padding: 20 },
  title: { color: '#102A43', fontSize: 20, fontWeight: '700' },
  outcome: { color: '#102A43', fontSize: 40, fontWeight: '900' },
  reason: { color: '#486581', fontSize: 18 },
  button: {
    alignItems: 'center',
    backgroundColor: '#0B6E69',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  confirmationActions: { gap: 10 },
});
