import * as Linking from 'expo-linking';
import { useEffect } from 'react';

import {
  parseActivationLink,
  type MobileActivationTarget,
} from './activation-link';

export type LinkDisposition =
  { kind: 'activate'; target: MobileActivationTarget } | { kind: 'ignored' };

export function resolveMobileLink(
  rawLink: string | null,
  allowedUniversalHost?: string,
): LinkDisposition {
  if (rawLink === null) return { kind: 'ignored' };
  const target = parseActivationLink(rawLink, allowedUniversalHost);
  return target === null ? { kind: 'ignored' } : { kind: 'activate', target };
}

export function useMobileLinkLifecycle(
  onActivation: (target: MobileActivationTarget) => void,
  allowedUniversalHost?: string,
): void {
  useEffect(() => {
    let active = true;
    const accept = (url: string | null) => {
      const disposition = resolveMobileLink(url, allowedUniversalHost);
      if (active && disposition.kind === 'activate')
        onActivation(disposition.target);
    };
    void Linking.getInitialURL().then(accept);
    const subscription = Linking.addEventListener('url', ({ url }) =>
      accept(url),
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, [allowedUniversalHost, onActivation]);
}
