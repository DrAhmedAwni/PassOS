import { readMobileRuntimeConfig } from '../runtime-config';

describe('mobile runtime configuration', () => {
  it('accepts explicit HTTPS API and universal-link hosts', () => {
    expect(
      readMobileRuntimeConfig({
        apiUrl: 'https://api.passos.example',
        appHost: 'app.passos.example',
        oidcIssuer: 'https://identity.passos.example',
        oidcClientId: 'passos-mobile',
        offlineSigningKeys:
          '{"offline-v1":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}',
      }),
    ).toEqual({
      apiBaseUrl: new URL('https://api.passos.example/'),
      universalLinkHost: 'app.passos.example',
      offlineSigningKeys: {
        'offline-v1': 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      },
      workforceOidc: {
        issuer: new URL('https://identity.passos.example/'),
        clientId: 'passos-mobile',
      },
    });
  });

  it.each([
    { apiUrl: '', appHost: 'app.passos.example' },
    { apiUrl: 'http://api.passos.example', appHost: 'app.passos.example' },
    { apiUrl: 'https://api.passos.example', appHost: '' },
    {
      apiUrl: 'https://api.passos.example',
      appHost: 'https://app.passos.example',
    },
  ])('rejects incomplete or unsafe production configuration: %o', values => {
    expect(() => readMobileRuntimeConfig(values)).toThrow(
      'MOBILE_RUNTIME_CONFIG_INVALID',
    );
  });

  it('rejects a partially configured workforce identity provider', () => {
    expect(() =>
      readMobileRuntimeConfig({
        apiUrl: 'https://api.passos.example',
        appHost: 'app.passos.example',
        oidcIssuer: 'https://identity.passos.example',
      }),
    ).toThrow('MOBILE_RUNTIME_CONFIG_INVALID');
  });

  it('rejects malformed offline signing keys', () => {
    expect(() =>
      readMobileRuntimeConfig({
        apiUrl: 'https://api.passos.example',
        appHost: 'app.passos.example',
        offlineSigningKeys: '{"offline-v1":"unsafe"}',
      }),
    ).toThrow('MOBILE_RUNTIME_CONFIG_INVALID');
  });
});
