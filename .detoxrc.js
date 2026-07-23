module.exports = {
  testRunner: {
    args: {
      config: 'jest.config.ts',
    },
    jest: {
      setupTimeout: 120000,
    },
  },
  apps: {
    'android.debug': {
      type: 'android.apk',
      binaryPath: 'apps/scanner-app/android/app/build/outputs/apk/debug/app-debug.apk',
      build:
        'cd apps/scanner-app/android && gradlew.bat assembleDebug assembleAndroidTest -DtestBuildType=debug',
    },
  },
  devices: {
    emulator: {
      type: 'android.emulator',
      device: { avdName: 'PassOS_API_35' },
    },
  },
  configurations: {
    'android.emu.debug': {
      device: 'emulator',
      app: 'android.debug',
    },
  },
};
