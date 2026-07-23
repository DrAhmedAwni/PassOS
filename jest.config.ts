import type { Config } from 'jest';

const config: Config = {
  clearMocks: true,
  moduleFileExtensions: ['js', 'json', 'ts', 'tsx'],
  passWithNoTests: true,
  preset: '@react-native/jest-preset',
  testEnvironment: 'node',
  testMatch: [
    '<rootDir>/apps/scanner-app/**/*.spec.ts?(x)',
    '<rootDir>/tests/e2e-scanner/**/*.spec.ts?(x)',
  ],
  transformIgnorePatterns: [
    'node_modules/.pnpm/(?!(?:@react-native\\+jest-preset|react-native@|@react-native\\+))',
  ],
};

export default config;
