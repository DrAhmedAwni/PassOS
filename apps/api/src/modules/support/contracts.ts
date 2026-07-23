export const supportContracts = Object.freeze({
  request: {
    purposeRequired: true,
    scopeRequired: true,
    actionsRequired: true,
    stepUpRequired: true,
  },
  approval: {
    tenantAuthorityRequired: true,
    platformRoleInsufficient: true,
  },
  session: {
    visible: true,
    timeBound: true,
    extensionReapproval: true,
    immediateRevocation: true,
    auditEveryAction: true,
  },
});
