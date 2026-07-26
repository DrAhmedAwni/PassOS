export type MobileActivationTarget = {
  kind: 'pass';
  linkToken: string;
  credential: string;
};

const opaqueTokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function parseActivationLink(
  rawLink: string,
  allowedUniversalHost = 'app.passos.example',
): MobileActivationTarget | null {
  try {
    const link = new URL(rawLink);
    let linkToken: string | undefined;

    if (link.protocol === 'passos:' && link.hostname === 'public') {
      const segments = link.pathname.split('/').filter(Boolean);
      if (segments[0] === 'pass-links') linkToken = segments[1];
    } else if (
      link.protocol === 'https:' &&
      link.hostname === allowedUniversalHost
    ) {
      const segments = link.pathname.split('/').filter(Boolean);
      if (segments[0] === 'public' && segments[1] === 'pass-links') {
        linkToken = segments[2];
      }
    }

    const fragment = new URLSearchParams(link.hash.slice(1));
    const credential = fragment.get('credential') ?? undefined;
    return linkToken !== undefined &&
      credential !== undefined &&
      opaqueTokenPattern.test(linkToken) &&
      opaqueTokenPattern.test(credential)
      ? { kind: 'pass', linkToken, credential }
      : null;
  } catch {
    return null;
  }
}
