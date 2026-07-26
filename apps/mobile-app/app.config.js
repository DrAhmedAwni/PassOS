/* global process */

const universalLinkHost = process.env.EXPO_PUBLIC_PASSOS_APP_HOST?.trim();

module.exports = {
  name: 'PassOS',
  slug: 'passos-mobile',
  owner: 'drahmedawni',
  version: '0.1.0',
  scheme: 'passos',
  orientation: 'default',
  platforms: ['android', 'ios'],
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'com.passos.mobile',
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
    ...(universalLinkHost
      ? { associatedDomains: [`applinks:${universalLinkHost}`] }
      : {}),
  },
  android: {
    package: 'com.passos.mobile',
    permissions: ['CAMERA', 'VIBRATE', 'android.permission.CAMERA'],
    ...(universalLinkHost
      ? {
          intentFilters: [
            {
              action: 'VIEW',
              autoVerify: true,
              data: [
                {
                  scheme: 'https',
                  host: universalLinkHost,
                  pathPrefix: '/public/pass-links/',
                },
              ],
              category: ['BROWSABLE', 'DEFAULT'],
            },
          ],
        }
      : {}),
  },
  plugins: [
    'expo-dev-client',
    [
      'expo-secure-store',
      {
        configureAndroidBackup: false,
        faceIDPermission:
          'Allow PassOS to protect access to your passes and staff session.',
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission: 'Allow PassOS staff to scan QR passes.',
        barcodeScannerEnabled: true,
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    'expo-notifications',
    'expo-localization',
    ['expo-sqlite', { useSQLCipher: true }],
    [
      'expo-build-properties',
      {
        android: {
          compileSdkVersion: 36,
          targetSdkVersion: 36,
          buildToolsVersion: '36.0.0',
        },
        ios: { deploymentTarget: '15.1' },
      },
    ],
  ],
  runtimeVersion: { policy: 'appVersion' },
  updates: {
    enabled: true,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
  extra: {
    eas: { projectId: '1555ce0a-5b59-49a0-a01d-c275de4a4559' },
  },
};
