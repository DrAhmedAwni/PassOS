import { useCallback, useEffect, useReducer } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  initialInvitationFlow,
  invitationFlowReducer,
  type InvitationFlowState,
} from './invitation-flow';

export type InvitationExperienceProps = {
  language: 'ar' | 'en';
  activateGuest: (
    token: string,
  ) => Promise<{ guestSessionExpiresAt: string; invitationReference: string }>;
  initialActivationToken?: string;
  initialState?: InvitationFlowState;
};

export function InvitationExperience({
  language,
  activateGuest,
  initialActivationToken,
  initialState = initialInvitationFlow,
}: InvitationExperienceProps): React.JSX.Element {
  const [state, dispatch] = useReducer(invitationFlowReducer, initialState);
  const arabic = language === 'ar';

  const activate = useCallback(
    async (token: string) => {
      dispatch({ type: 'OPEN_INVITATION', token });
      try {
        dispatch({
          type: 'ACTIVATION_SUCCEEDED',
          ...(await activateGuest(token)),
        });
      } catch {
        dispatch({ type: 'ACTIVATION_FAILED' });
      }
    },
    [activateGuest],
  );

  useEffect(() => {
    if (initialActivationToken !== undefined) {
      void activate(initialActivationToken);
    }
  }, [activate, initialActivationToken]);

  if (state.status === 'idle' || state.status === 'activating') {
    return (
      <Message
        title={arabic ? 'تفعيل التصريح' : 'Pass activation'}
        detail={
          state.status === 'activating'
            ? arabic
              ? 'جارٍ فتح رابط التصريح بأمان…'
              : 'Opening the pass link securely…'
            : arabic
              ? 'افتح رابط الدعوة الذي أرسله مسؤول العميل لإضافة التصريح.'
              : 'Open the invitation link sent by the client administrator to add the pass.'
        }
      />
    );
  }

  if (state.status === 'guest-active') {
    return (
      <Message
        title={arabic ? 'تم تفعيل التصريح' : 'Pass activated'}
        detail={state.invitationReference ?? ''}
      />
    );
  }

  const existing = state.status === 'already-activated';
  const retryToken =
    state.status === 'error' ? state.activationToken : undefined;
  return (
    <View accessibilityRole="alert" style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {arabic ? 'تعذر تفعيل التصريح' : 'Pass could not be activated'}
      </Text>
      <Text style={styles.detail}>
        {existing
          ? arabic
            ? 'افتح التصريح الموجود بالفعل على هذا الجهاز.'
            : 'Open the pass that is already stored on this device.'
          : arabic
            ? 'اطلب من مسؤول العميل رابطاً جديداً أو حاول مرة أخرى عند عودة الاتصال.'
            : 'Ask the client administrator for a new link, or retry when the connection returns.'}
      </Text>
      {retryToken !== undefined ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void activate(retryToken)}
          style={styles.button}
        >
          <Text style={styles.buttonText}>
            {arabic ? 'إعادة المحاولة' : 'Retry'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Message({
  title,
  detail,
}: {
  title: string;
  detail: string;
}): React.JSX.Element {
  return (
    <View accessibilityRole="summary" style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.detail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D6DEE8',
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 20,
  },
  title: { color: '#102A43', fontSize: 20, fontWeight: '700' },
  detail: { color: '#486581', fontSize: 16, lineHeight: 24 },
  button: {
    alignItems: 'center',
    backgroundColor: '#0B6E69',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
