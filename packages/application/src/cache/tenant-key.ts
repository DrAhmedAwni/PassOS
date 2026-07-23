const safeKeyPart = /^[a-zA-Z0-9._-]+$/u;

function assertSafePart(value: string): void {
  if (!safeKeyPart.test(value)) {
    throw new Error('INVALID_CACHE_KEY_PART');
  }
}

export function tenantRedisKey(
  environment: string,
  tenantId: string,
  namespace: string,
  key: string,
): string {
  [environment, tenantId, namespace, key].forEach(assertSafePart);
  return `passos:${environment}:${tenantId}:${namespace}:${key}`;
}
