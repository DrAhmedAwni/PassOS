export const commercialContracts = Object.freeze({
  subscription: {
    effectiveTime: true,
    providerStateSeparated: true,
    idempotentProvisioning: true,
  },
  entitlement: {
    packageResolution: true,
    explicitOverrides: true,
    accessTruthExcluded: true,
  },
  usage: {
    appendOnly: true,
    idempotencyRequired: true,
    correctionsReferenceOriginal: true,
  },
  lifecycle: {
    impactPreviewRequired: true,
    accessTruthImmutable: true,
    offboardingFoundation: true,
  },
});
