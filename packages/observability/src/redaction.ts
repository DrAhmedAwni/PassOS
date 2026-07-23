const sensitiveKey =
  /^(authorization|cookie|password|secret|token|accessToken|refreshToken|idToken|qrPresentation|credential|credentialPresentation|linkToken|publicLinkToken|email|phone|nationalId)$/iu;

export function redactTelemetry(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactTelemetry);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [
        key,
        sensitiveKey.test(key) ? '[REDACTED]' : redactTelemetry(nested),
      ]),
    );
  }
  return value;
}
