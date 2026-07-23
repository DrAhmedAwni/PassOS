import type { ClassifiedValue, LifecycleStatus } from '../shared/primitives.js';

export interface Account {
  readonly id: string;
  readonly tenantId: string;
  readonly subject: string;
  readonly lifecycle: LifecycleStatus;
  readonly version: number;
}

export interface IdentityContact {
  readonly email?: string;
  readonly phone?: string;
}

export interface Identity {
  readonly id: string;
  readonly tenantId: string;
  readonly kind: 'person' | 'service';
  readonly displayName: string;
  readonly contact: ClassifiedValue<IdentityContact>;
  readonly accountRequired: boolean;
  readonly accountId?: string;
  readonly lifecycle: LifecycleStatus;
  readonly mergeRootId?: string;
  readonly version: number;
}

export interface IdentityAccountLink {
  readonly id: string;
  readonly tenantId: string;
  readonly identityId: string;
  readonly accountId: string;
  readonly linkedAt: string;
  readonly unlinkedAt?: string;
}

export interface IdentityMergeLineage {
  readonly id: string;
  readonly tenantId: string;
  readonly sourceIdentityId: string;
  readonly targetIdentityId: string;
  readonly reason: string;
  readonly actorId: string;
  readonly mergedAt: string;
}

export function createIdentity(input: Omit<Identity, 'version'>): Identity {
  if (input.id.trim().length === 0 || input.tenantId.trim().length === 0) {
    throw new Error('IDENTITY_SCOPE_REQUIRED');
  }
  if (input.displayName.trim().length === 0) throw new Error('IDENTITY_NAME_REQUIRED');
  if (input.accountRequired && input.accountId === undefined) {
    throw new Error('IDENTITY_ACCOUNT_REQUIRED');
  }
  return Object.freeze({
    ...input,
    displayName: input.displayName.trim(),
    contact: Object.freeze({
      ...input.contact,
      value: Object.freeze({ ...input.contact.value }),
    }),
    version: 1,
  });
}
