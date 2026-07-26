import { resolveMobileLink } from '../link-lifecycle';

describe('mobile link lifecycle', () => {
  it('accepts governed custom and universal delivered-Pass links', () => {
    const linkToken = 'L'.repeat(43);
    const credential = 'C'.repeat(43);
    expect(
      resolveMobileLink(
        `passos://public/pass-links/${linkToken}#credential=${credential}`,
      ),
    ).toMatchObject({
      kind: 'activate',
    });
    expect(
      resolveMobileLink(
        `https://app.passos.example/public/pass-links/${linkToken}#credential=${credential}`,
      ),
    ).toMatchObject({ kind: 'activate' });
  });

  it('ignores malformed, foreign, and missing links without exposing token data', () => {
    expect(
      resolveMobileLink(
        `https://evil.example/public/pass-links/${'L'.repeat(43)}#credential=${'C'.repeat(43)}`,
      ),
    ).toEqual({
      kind: 'ignored',
    });
    expect(resolveMobileLink(null)).toEqual({ kind: 'ignored' });
  });
});
