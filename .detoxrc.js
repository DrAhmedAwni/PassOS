module.exports = {
  testRunner: {
    args: {
      config: 'tests/e2e-mobile/jest.config.js',
    },
    jest: {
      setupTimeout: 120000,
    },
  },
  apps: {
    'android.debug': {
      type: 'android.apk',
      binaryPath: 'apps/mobile-app/android/app/build/outputs/apk/debug/app-debug.apk',
      build:
        'pnpm mobile:prebuild && cd apps/mobile-app/android && gradlew.bat assembleDebug assembleAndroidTest -DtestBuildType=debug',
    },
    'ios.debug': {
      type: 'ios.app',
      binaryPath: 'apps/mobile-app/ios/build/Build/Products/Debug-iphonesimulator/PassOS.app',
      build:
        'pnpm mobile:prebuild && xcodebuild -workspace apps/mobile-app/ios/PassOS.xcworkspace -scheme PassOS -configuration Debug -sdk iphonesimulator -derivedDataPath apps/mobile-app/ios/build',
    },
  },
  devices: {
    'android.emulator': {
      type: 'android.emulator',
      device: { avdName: 'PassOS_API_36' },
    },
    'ios.simulator': {
      type: 'ios.simulator',
      device: { type: 'iPhone 16' },
    },
  },
  configurations: {
    'android.emu.debug': {
      device: 'android.emulator',
      app: 'android.debug',
    },
    'ios.sim.debug': {
      device: 'ios.simulator',
      app: 'ios.debug',
    },
  },
};
