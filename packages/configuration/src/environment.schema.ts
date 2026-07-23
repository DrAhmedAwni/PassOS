export const environmentKeys = [
  'PASSOS_ENVIRONMENT',
  'PASSOS_API_PORT',
  'PASSOS_DATABASE_URL',
  'PASSOS_REDIS_URL',
  'PASSOS_OBJECT_STORAGE_ENDPOINT',
  'PASSOS_OBJECT_STORAGE_BUCKET',
  'PASSOS_OIDC_ISSUER',
  'PASSOS_OIDC_CLIENT_ID',
  'PASSOS_CREDENTIAL_LOOKUP_KEY',
  'PASSOS_CREDENTIAL_KEY_PROFILE_ID',
] as const;

export type EnvironmentKey = (typeof environmentKeys)[number];
export type PassosEnvironment = 'local' | 'test' | 'staging' | 'production';

export interface ValidatedEnvironment {
  readonly PASSOS_ENVIRONMENT: PassosEnvironment;
  readonly PASSOS_API_PORT: number;
  readonly PASSOS_DATABASE_URL: string;
  readonly PASSOS_REDIS_URL: string;
  readonly PASSOS_OBJECT_STORAGE_ENDPOINT: string;
  readonly PASSOS_OBJECT_STORAGE_BUCKET: string;
  readonly PASSOS_OIDC_ISSUER: string;
  readonly PASSOS_OIDC_CLIENT_ID: string;
  readonly PASSOS_CREDENTIAL_LOOKUP_KEY: string;
  readonly PASSOS_CREDENTIAL_KEY_PROFILE_ID: string;
}

function required(source: NodeJS.ProcessEnv, key: EnvironmentKey): string {
  const value = source[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export function validateEnvironment(source: NodeJS.ProcessEnv): ValidatedEnvironment {
  const environment = required(source, 'PASSOS_ENVIRONMENT');
  if (!['local', 'test', 'staging', 'production'].includes(environment)) {
    throw new Error('PASSOS_ENVIRONMENT must be local, test, staging, or production');
  }

  const port = Number(required(source, 'PASSOS_API_PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PASSOS_API_PORT must be an integer between 1 and 65535');
  }

  return {
    PASSOS_ENVIRONMENT: environment as PassosEnvironment,
    PASSOS_API_PORT: port,
    PASSOS_DATABASE_URL: required(source, 'PASSOS_DATABASE_URL'),
    PASSOS_REDIS_URL: required(source, 'PASSOS_REDIS_URL'),
    PASSOS_OBJECT_STORAGE_ENDPOINT: required(source, 'PASSOS_OBJECT_STORAGE_ENDPOINT'),
    PASSOS_OBJECT_STORAGE_BUCKET: required(source, 'PASSOS_OBJECT_STORAGE_BUCKET'),
    PASSOS_OIDC_ISSUER: required(source, 'PASSOS_OIDC_ISSUER'),
    PASSOS_OIDC_CLIENT_ID: required(source, 'PASSOS_OIDC_CLIENT_ID'),
    PASSOS_CREDENTIAL_LOOKUP_KEY: required(source, 'PASSOS_CREDENTIAL_LOOKUP_KEY'),
    PASSOS_CREDENTIAL_KEY_PROFILE_ID: required(source, 'PASSOS_CREDENTIAL_KEY_PROFILE_ID'),
  };
}
