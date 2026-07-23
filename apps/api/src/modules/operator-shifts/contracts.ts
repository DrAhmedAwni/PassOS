export const us11ShiftRouteContracts = {
  start: {
    method: 'POST',
    path: '/v1/operator-shifts',
    deviceProofRequired: true,
    operatorSessionRequired: true,
    exactContextRequired: true,
  },
  handoff: {
    method: 'POST',
    path: '/v1/operator-shifts/{shiftId}/handoff',
    receivingOperatorAuthenticationRequired: true,
    distinctOperatorRequired: true,
  },
  end: {
    method: 'POST',
    path: '/v1/operator-shifts/{shiftId}/end',
    unresolvedEvidencePreserved: true,
    forceCloseAuthorityRequired: true,
  },
} as const;
