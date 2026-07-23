export interface InvitationRouteContract {
  readonly method: 'GET' | 'POST';
  readonly path: string;
  readonly tenantScoped: boolean;
  readonly idempotencyRequired: boolean;
  readonly validationErrors: readonly string[];
}

export const us2RouteContracts: readonly InvitationRouteContract[] = Object.freeze([
  route('GET', '/v1/identities'),
  route('POST', '/v1/identities'),
  route('GET', '/v1/identities/:identityId/relationships'),
  route('POST', '/v1/identities/:identityId/relationships'),
  route('GET', '/v1/invitations'),
  route('POST', '/v1/invitations'),
  route('POST', '/v1/invitations/:invitationId/submit'),
  route('POST', '/v1/notifications/:notificationId/retry'),
]);

function route(method: InvitationRouteContract['method'], path: string): InvitationRouteContract {
  return Object.freeze({
    method,
    path,
    tenantScoped: true,
    idempotencyRequired: method === 'POST',
    validationErrors: Object.freeze([
      'VALIDATION_ERROR',
      'TENANT_CONTEXT_REQUIRED',
      'HOST_NOT_ELIGIBLE',
    ]),
  });
}
