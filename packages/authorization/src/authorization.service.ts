export type AuthorizationDenialReason =
  | 'PRINCIPAL_INACTIVE'
  | 'TENANT_INACTIVE'
  | 'ORGANIZATION_INACTIVE'
  | 'PERMISSION_MISSING'
  | 'AUTHORITY_INACTIVE'
  | 'AUTHORITY_OUT_OF_SCOPE'
  | 'AUTHORITY_ACTION_DENIED'
  | 'ENTITLEMENT_INACTIVE'
  | 'RESOURCE_INACTIVE'
  | 'RELATIONSHIP_INELIGIBLE'
  | 'PURPOSE_REQUIRED'
  | 'STEP_UP_REQUIRED';

export interface AuthorizationContext {
  readonly principal: {
    readonly id: string;
    readonly kind: 'account' | 'device' | 'server-client';
    readonly active: boolean;
  };
  readonly tenant: { readonly id: string; readonly active: boolean };
  readonly organization: { readonly id: string; readonly active: boolean };
  readonly permission: { readonly required: string; readonly granted: boolean };
  readonly authority: {
    readonly active: boolean;
    readonly inScope: boolean;
    readonly actionAllowed: boolean;
  };
  readonly entitlement: { readonly required: string; readonly active: boolean };
  readonly lifecycle: { readonly resourceActive: boolean };
  readonly relationship: { readonly required: boolean; readonly eligible: boolean };
  readonly assurance: {
    readonly stepUpRequired: boolean;
    readonly stepUpSatisfied: boolean;
  };
  readonly purpose: { readonly required: boolean; readonly supplied: boolean };
}

export type AuthorizationDecision =
  | { readonly allowed: true; readonly reasons: readonly [] }
  | {
      readonly allowed: false;
      readonly reasons: readonly AuthorizationDenialReason[];
    };

export class AuthorizationService {
  decide(context: AuthorizationContext): AuthorizationDecision {
    const reasons: AuthorizationDenialReason[] = [];

    if (!context.principal.active) reasons.push('PRINCIPAL_INACTIVE');
    if (!context.tenant.active) reasons.push('TENANT_INACTIVE');
    if (!context.organization.active) reasons.push('ORGANIZATION_INACTIVE');
    if (!context.permission.granted) reasons.push('PERMISSION_MISSING');
    if (!context.authority.active) reasons.push('AUTHORITY_INACTIVE');
    if (!context.authority.inScope) reasons.push('AUTHORITY_OUT_OF_SCOPE');
    if (!context.authority.actionAllowed) reasons.push('AUTHORITY_ACTION_DENIED');
    if (!context.entitlement.active) reasons.push('ENTITLEMENT_INACTIVE');
    if (!context.lifecycle.resourceActive) reasons.push('RESOURCE_INACTIVE');
    if (context.relationship.required && !context.relationship.eligible) {
      reasons.push('RELATIONSHIP_INELIGIBLE');
    }
    if (context.purpose.required && !context.purpose.supplied) {
      reasons.push('PURPOSE_REQUIRED');
    }
    if (context.assurance.stepUpRequired && !context.assurance.stepUpSatisfied) {
      reasons.push('STEP_UP_REQUIRED');
    }

    return reasons.length === 0 ? { allowed: true, reasons: [] } : { allowed: false, reasons };
  }

  enforce(context: AuthorizationContext): void {
    const decision = this.decide(context);
    if (!decision.allowed) {
      throw new AuthorizationDeniedError(decision.reasons);
    }
  }
}

export class AuthorizationDeniedError extends Error {
  constructor(readonly reasons: readonly AuthorizationDenialReason[]) {
    super('AUTHORIZATION_DENIED');
    this.name = 'AuthorizationDeniedError';
  }
}
