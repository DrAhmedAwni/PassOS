import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { resolveMobileLink } from '../linking/link-lifecycle';
import type { MobileActivationTarget } from '../linking/activation-link';

export function notificationLink(
  response: Notifications.NotificationResponse,
): string | null {
  const value = response.notification.request.content.data.url;
  return typeof value === 'string' ? value : null;
}

export function useNotificationLinkLifecycle(
  onActivation: (target: MobileActivationTarget) => void,
  allowedUniversalHost?: string,
): void {
  useEffect(() => {
    const accept = (response: Notifications.NotificationResponse | null) => {
      if (response === null) return;
      const url = notificationLink(response);
      if (url === null) return;
      const disposition = resolveMobileLink(url, allowedUniversalHost);
      if (disposition.kind === 'activate') onActivation(disposition.target);
    };
    void Notifications.getLastNotificationResponseAsync()
      .then(accept)
      .catch(() => undefined);
    const subscription =
      Notifications.addNotificationResponseReceivedListener(accept);
    return () => subscription.remove();
  }, [allowedUniversalHost, onActivation]);
}
