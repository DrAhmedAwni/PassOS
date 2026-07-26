export const environmentKeys = [
  'PASSOS_ENVIRONMENT',
  'PASSOS_API_PORT',
  'PASSOS_DATABASE_URL',
  'PASSOS_REDIS_URL',
  'PASSOS_OBJECT_STORAGE_ENDPOINT',
  'PASSOS_OBJECT_STORAGE_BUCKET',
  'PASSOS_OIDC_ISSUER',
  'PASSOS_OIDC_JWKS_URI',
  'PASSOS_OIDC_CLIENT_ID',
  'PASSOS_OIDC_AUDIENCES',
  'PASSOS_CREDENTIAL_LOOKUP_KEY',
  'PASSOS_CREDENTIAL_KEY_PROFILE_ID',
  'PASSOS_DELIVERY_SECRET_KEY',
  'PASSOS_DELIVERY_SECRET_KEY_PROFILE_ID',
  'PASSOS_MOBILE_PUBLIC_BASE_URL',
  'PASSOS_NOTIFICATION_MODE',
  'PASSOS_CORS_ALLOWED_ORIGINS',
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
  readonly PASSOS_OIDC_JWKS_URI: string;
  readonly PASSOS_OIDC_CLIENT_ID: string;
  readonly PASSOS_OIDC_AUDIENCES: string;
  readonly PASSOS_CREDENTIAL_LOOKUP_KEY: string;
  readonly PASSOS_CREDENTIAL_KEY_PROFILE_ID: string;
  readonly PASSOS_DELIVERY_SECRET_KEY: string;
  readonly PASSOS_DELIVERY_SECRET_KEY_PROFILE_ID: string;
  readonly PASSOS_MOBILE_PUBLIC_BASE_URL: string;
  readonly PASSOS_NOTIFICATION_MODE: 'local-smtp' | 'webhook';
  readonly PASSOS_NOTIFICATION_WEBHOOK_URL?: string;
  readonly PASSOS_NOTIFICATION_WEBHOOK_TOKEN?: string;
  readonly PASSOS_CORS_ALLOWED_ORIGINS: string;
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
  const deliveryKey = required(source, 'PASSOS_DELIVERY_SECRET_KEY');
  if (Buffer.from(deliveryKey, 'base64').length !== 32) {
    throw new Error('PASSOS_DELIVERY_SECRET_KEY must decode to exactly 32 bytes');
  }
  const mobilePublicBaseUrl = required(source, 'PASSOS_MOBILE_PUBLIC_BASE_URL');
  const mobileUrl = new URL(mobilePublicBaseUrl);
  if (
    mobileUrl.protocol !== 'https:' &&
    !(['local', 'test'].includes(environment) && mobileUrl.protocol === 'passos:')
  ) {
    throw new Error('PASSOS_MOBILE_PUBLIC_BASE_URL must use HTTPS');
  }
  const notificationMode = required(source, 'PASSOS_NOTIFICATION_MODE');
  if (!['local-smtp', 'webhook'].includes(notificationMode)) {
    throw new Error('PASSOS_NOTIFICATION_MODE must be local-smtp or webhook');
  }
  if (['staging', 'production'].includes(environment) && notificationMode !== 'webhook') {
    throw new Error('Governed environments require webhook notification delivery');
  }
  const webhookUrl = source.PASSOS_NOTIFICATION_WEBHOOK_URL?.trim();
  const webhookToken = source.PASSOS_NOTIFICATION_WEBHOOK_TOKEN?.trim();
  if (
    notificationMode === 'webhook' &&
    (webhookUrl === undefined ||
      new URL(webhookUrl).protocol !== 'https:' ||
      webhookToken === undefined ||
      webhookToken.length < 20)
  ) {
    throw new Error('Webhook notification configuration is invalid');
  }

  return {
    PASSOS_ENVIRONMENT: environment as PassosEnvironment,
    PASSOS_API_PORT: port,
    PASSOS_DATABASE_URL: required(source, 'PASSOS_DATABASE_URL'),
    PASSOS_REDIS_URL: required(source, 'PASSOS_REDIS_URL'),
    PASSOS_OBJECT_STORAGE_ENDPOINT: required(source, 'PASSOS_OBJECT_STORAGE_ENDPOINT'),
    PASSOS_OBJECT_STORAGE_BUCKET: required(source, 'PASSOS_OBJECT_STORAGE_BUCKET'),
    PASSOS_OIDC_ISSUER: required(source, 'PASSOS_OIDC_ISSUER'),
    PASSOS_OIDC_JWKS_URI: required(source, 'PASSOS_OIDC_JWKS_URI'),
    PASSOS_OIDC_CLIENT_ID: required(source, 'PASSOS_OIDC_CLIENT_ID'),
    PASSOS_OIDC_AUDIENCES: required(source, 'PASSOS_OIDC_AUDIENCES'),
    PASSOS_CREDENTIAL_LOOKUP_KEY: required(source, 'PASSOS_CREDENTIAL_LOOKUP_KEY'),
    PASSOS_CREDENTIAL_KEY_PROFILE_ID: required(source, 'PASSOS_CREDENTIAL_KEY_PROFILE_ID'),
    PASSOS_DELIVERY_SECRET_KEY: deliveryKey,
    PASSOS_DELIVERY_SECRET_KEY_PROFILE_ID: required(
      source,
      'PASSOS_DELIVERY_SECRET_KEY_PROFILE_ID',
    ),
    PASSOS_MOBILE_PUBLIC_BASE_URL: mobilePublicBaseUrl,
    PASSOS_NOTIFICATION_MODE: notificationMode as 'local-smtp' | 'webhook',
    ...(webhookUrl === undefined ? {} : { PASSOS_NOTIFICATION_WEBHOOK_URL: webhookUrl }),
    ...(webhookToken === undefined ? {} : { PASSOS_NOTIFICATION_WEBHOOK_TOKEN: webhookToken }),
    PASSOS_CORS_ALLOWED_ORIGINS: required(source, 'PASSOS_CORS_ALLOWED_ORIGINS'),
  };
}
