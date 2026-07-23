export const us12ExceptionContracts = {
  restrictions: { tenantScoped: true, sensitiveDisclosurePermission: true },
  review: { supervisorAuthorityRequired: true, noImplicitAllow: true },
  warning: { explicitAcknowledgmentRequired: true, idempotent: true },
  override: { stepUpRequired: true, boundedExpiry: true, prohibitedTypesFailClosed: true },
  incident: { rapidCapture: true, returnsScannerToReady: true, minimumData: true },
} as const;
