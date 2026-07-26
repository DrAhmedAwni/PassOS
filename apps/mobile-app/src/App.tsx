import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { type MobilePass } from './features/pass-wallet/pass-wallet';
import { PassWalletScreen } from './features/pass-wallet/PassWalletScreen';
import {
  CreateInvitationCard,
  type CreateInvitationInput,
} from './features/invitations/CreateInvitationCard';
import type {
  MobileHostContext,
  MobileInvitationResult,
} from './platform/api/mobile-api';
import { StaffHome } from './features/staff/StaffHome';
import {
  StaffEnrollmentCard,
  type StaffEnrollmentView,
} from './features/staff/enrollment/StaffEnrollmentCard';
import type { StaffScannerProps } from './features/staff/scanning/StaffScanner';
import { useMobileLinkLifecycle } from './platform/linking/link-lifecycle';
import type { MobileActivationTarget } from './platform/linking/activation-link';
import {
  authorizeMobileMode,
  availableMobileModes,
  type MobileMode,
  type MobilePrincipal,
} from './platform/modes/mobile-mode';
import { useNotificationLinkLifecycle } from './platform/notifications/notification-routing';

const defaultPrincipal: MobilePrincipal = {
  canUsePassMode: true,
  staff: null,
};

const unavailableStaffEvaluation: StaffScannerProps['onEvaluate'] = () =>
  Promise.reject(new Error('MOBILE_STAFF_SERVICE_UNAVAILABLE'));
const unavailableStaffConfirmation: StaffScannerProps['onConfirm'] = () =>
  Promise.reject(new Error('MOBILE_STAFF_SERVICE_UNAVAILABLE'));
const unavailableStaffIncident: StaffScannerProps['onIncident'] = () =>
  Promise.reject(new Error('MOBILE_STAFF_SERVICE_UNAVAILABLE'));
const unavailablePassActivation = () =>
  Promise.reject(new Error('MOBILE_PASS_SERVICE_UNAVAILABLE'));
const unavailablePassAcknowledgment = () =>
  Promise.reject(new Error('MOBILE_PASS_ACKNOWLEDGMENT_UNAVAILABLE'));

export type AppProps = {
  principal?: MobilePrincipal;
  language?: 'ar' | 'en';
  passes?: readonly MobilePass[];
  activatePass?: (target: MobileActivationTarget) => Promise<MobilePass>;
  acknowledgePass?: (pass: MobilePass) => Promise<MobilePass>;
  invitationAccess?: {
    context: MobileHostContext;
    onCreate: (input: CreateInvitationInput) => Promise<MobileInvitationResult>;
  };
  universalLinkHost?: string;
  staffEvaluate?: StaffScannerProps['onEvaluate'];
  staffConfirm?: StaffScannerProps['onConfirm'];
  staffIncident?: StaffScannerProps['onIncident'];
  accountAccess?: {
    status: 'signed-out' | 'signing-in' | 'signed-in' | 'failed';
    onSignIn: () => Promise<void>;
    onSignOut: () => Promise<void>;
    enrollment: {
      state: StaffEnrollmentView;
      onSubmit: (code: string) => Promise<void>;
      onRefresh: () => Promise<void>;
      onReset: () => Promise<void>;
      readiness: 'waiting-assignment' | 'ready-to-start' | 'shift-active';
      onStartShift: () => Promise<void>;
      onEndShift: () => Promise<void>;
      onHandoffShift: () => Promise<void>;
      offlineStatus: 'disabled' | 'preparing' | 'ready' | 'syncing' | 'failed';
    };
  };
};

export function App({
  principal = defaultPrincipal,
  language = 'en',
  passes = [],
  activatePass = unavailablePassActivation,
  acknowledgePass = unavailablePassAcknowledgment,
  invitationAccess,
  universalLinkHost,
  staffEvaluate = unavailableStaffEvaluation,
  staffConfirm = unavailableStaffConfirmation,
  staffIncident = unavailableStaffIncident,
  accountAccess,
}: AppProps): React.JSX.Element {
  const modes = useMemo(() => availableMobileModes(principal), [principal]);
  const [mode, setMode] = useState<MobileMode>(modes[0] ?? 'pass');
  const [walletPasses, setWalletPasses] =
    useState<readonly MobilePass[]>(passes);
  const [activationState, setActivationState] = useState<
    'idle' | 'activating' | 'failed'
  >('idle');

  useEffect(() => setWalletPasses(passes), [passes]);

  const acceptLink = useCallback(
    (target: MobileActivationTarget) => {
      setActivationState('activating');
      setMode('pass');
      void activatePass(target)
        .then(activatedPass => {
          setWalletPasses(current => [
            activatedPass,
            ...current.filter(pass => pass.id !== activatedPass.id),
          ]);
          setActivationState('idle');
        })
        .catch(() => setActivationState('failed'));
    },
    [activatePass],
  );

  useMobileLinkLifecycle(acceptLink, universalLinkHost);
  useNotificationLinkLifecycle(acceptLink, universalLinkHost);

  const selectMode = (requestedMode: MobileMode) => {
    setMode(authorizeMobileMode(principal, requestedMode));
  };

  const acknowledgeWalletPass = async (pass: MobilePass): Promise<void> => {
    const acknowledged = await acknowledgePass(pass);
    setWalletPasses(current =>
      current.map(candidate =>
        candidate.id === acknowledged.id ? acknowledged : candidate,
      ),
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />
        <ScrollView
          contentContainerStyle={[
            styles.container,
            language === 'ar' && styles.rtl,
          ]}
        >
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}>
                <Text style={styles.brandMarkText}>P</Text>
              </View>
              <View style={styles.brandCopy}>
                <Text accessibilityRole="header" style={styles.brand}>
                  PassOS
                </Text>
                <Text style={styles.eyebrow}>
                  {language === 'ar'
                    ? 'دخول آمن. ببساطة.'
                    : 'SECURE ACCESS, SIMPLIFIED'}
                </Text>
              </View>
              <View style={styles.securityPill}>
                <View style={styles.securityDot} />
                <Text style={styles.securityPillText}>
                  {language === 'ar' ? 'محمي' : 'Protected'}
                </Text>
              </View>
            </View>
            <Text style={styles.subtitle}>
              {language === 'ar'
                ? 'تصاريح الزوار وأدوات الموظفين المصرح بها في تجربة واحدة سهلة.'
                : 'Visitor passes and authorized staff tools in one effortless experience.'}
            </Text>
          </View>
          {accountAccess ? (
            <>
              <View style={styles.accountBar}>
                <View
                  style={[
                    styles.accountStatus,
                    accountAccess.status === 'signed-in' &&
                      styles.accountStatusActive,
                    accountAccess.status === 'failed' &&
                      styles.accountStatusFailed,
                  ]}
                />
                <Text style={styles.accountText}>
                  {accountAccess.status === 'signed-in'
                    ? language === 'ar'
                      ? 'تم تسجيل دخول حساب العمل'
                      : 'Work account signed in'
                    : accountAccess.status === 'failed'
                      ? language === 'ar'
                        ? 'تعذر تسجيل الدخول'
                        : 'Sign-in failed'
                      : language === 'ar'
                        ? 'سجّل الدخول للوصول إلى أدوات المستخدم أو الموظف المصرح بها'
                        : 'Sign in for authorized resident or staff tools'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={accountAccess.status === 'signing-in'}
                  onPress={() =>
                    void (accountAccess.status === 'signed-in'
                      ? accountAccess.onSignOut()
                      : accountAccess.onSignIn())
                  }
                  style={styles.accountButton}
                >
                  <Text style={styles.accountButtonText}>
                    {accountAccess.status === 'signed-in'
                      ? language === 'ar'
                        ? 'تسجيل الخروج'
                        : 'Sign out'
                      : accountAccess.status === 'signing-in'
                        ? language === 'ar'
                          ? 'جارٍ تسجيل الدخول…'
                          : 'Signing in…'
                        : language === 'ar'
                          ? 'تسجيل الدخول'
                          : 'Sign in'}
                  </Text>
                </Pressable>
              </View>
              {accountAccess.status === 'signed-in' ? (
                <StaffEnrollmentCard
                  language={language}
                  {...accountAccess.enrollment}
                />
              ) : null}
            </>
          ) : null}

          {modes.length > 1 ? (
            <Selector
              labels={
                language === 'ar'
                  ? { pass: 'تصاريحي', staff: 'ماسح الموظف' }
                  : { pass: 'My Passes', staff: 'Staff Scanner' }
              }
              onSelect={value => selectMode(value as MobileMode)}
              options={modes}
              selected={mode}
            />
          ) : null}

          <View style={styles.content}>
            {activationState !== 'idle' ? (
              <View
                accessibilityRole={
                  activationState === 'failed' ? 'alert' : 'summary'
                }
                style={styles.activationMessage}
              >
                <Text style={styles.activationMessageText}>
                  {activationState === 'activating'
                    ? language === 'ar'
                      ? 'جارٍ فتح التصريح بأمان…'
                      : 'Opening your pass securely…'
                    : language === 'ar'
                      ? 'تعذر فتح التصريح. تحقق من الاتصال أو اطلب رابطاً جديداً.'
                      : 'The pass could not be opened. Check your connection or request a new link.'}
                </Text>
              </View>
            ) : null}
            {mode === 'staff' ? (
              <StaffHome
                language={language}
                onConfirm={staffConfirm}
                onEvaluate={staffEvaluate}
                onIncident={staffIncident}
              />
            ) : (
              <>
                {invitationAccess ? (
                  <CreateInvitationCard
                    context={invitationAccess.context}
                    language={language}
                    onCreate={invitationAccess.onCreate}
                  />
                ) : null}
                <PassWalletScreen
                  language={language}
                  onAcknowledge={acknowledgeWalletPass}
                  passes={walletPasses}
                />
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Selector({
  labels,
  onSelect,
  options,
  selected,
}: {
  labels: Readonly<Record<string, string>>;
  onSelect: (value: string) => void;
  options: readonly string[];
  selected: string;
}): React.JSX.Element {
  return (
    <View accessibilityRole="tablist" style={styles.selector}>
      {options.map(option => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: selected === option }}
          key={option}
          onPress={() => onSelect(option)}
          style={[
            styles.selectorButton,
            selected === option && styles.selectorButtonSelected,
          ]}
        >
          <Text
            style={[
              styles.selectorText,
              selected === option && styles.selectorTextSelected,
            ]}
          >
            {labels[option]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#F2F7F6', flex: 1 },
  container: {
    flexGrow: 1,
    paddingBottom: 40,
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  hero: {
    backgroundColor: '#0D363D',
    borderRadius: 24,
    overflow: 'hidden',
    padding: 20,
  },
  brandRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  brandMark: {
    alignItems: 'center',
    backgroundColor: '#25B8A5',
    borderRadius: 14,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  brandMarkText: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  brandCopy: { flex: 1 },
  brand: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
  },
  eyebrow: {
    color: '#84D9CE',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.15,
    marginTop: 2,
  },
  securityPill: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF14',
    borderColor: '#FFFFFF24',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  securityDot: {
    backgroundColor: '#5DE1B8',
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  securityPillText: { color: '#EAF9F6', fontSize: 11, fontWeight: '700' },
  subtitle: {
    color: '#C4DAD9',
    fontSize: 15,
    lineHeight: 23,
    marginTop: 18,
    maxWidth: 330,
  },
  selector: {
    backgroundColor: '#DFEAE9',
    borderRadius: 15,
    flexDirection: 'row',
    marginTop: 18,
    padding: 5,
  },
  selectorButton: {
    alignItems: 'center',
    borderRadius: 11,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
  },
  selectorButtonSelected: {
    backgroundColor: '#087F73',
    shadowColor: '#0B3E3A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  selectorText: { color: '#466269', fontSize: 15, fontWeight: '700' },
  selectorTextSelected: { color: '#FFFFFF' },
  content: { marginTop: 20 },
  activationMessage: {
    backgroundColor: '#FFF8E1',
    borderColor: '#D69E2E',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
    padding: 12,
  },
  activationMessageText: { color: '#744210', fontSize: 15, lineHeight: 22 },
  accountBar: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D5E3E1',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    marginTop: 16,
    padding: 14,
  },
  accountStatus: {
    backgroundColor: '#A8B8BC',
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  accountStatusActive: { backgroundColor: '#1EA779' },
  accountStatusFailed: { backgroundColor: '#C84A4A' },
  accountText: { color: '#334F57', flex: 1, fontSize: 14, lineHeight: 20 },
  accountButton: {
    backgroundColor: '#183F49',
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  accountButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  rtl: { direction: 'rtl' },
});

export default App;
