import { randomUUID } from 'node:crypto';

import {
  classifiedValue,
  createIdentity,
  type Identity,
  type IdentityContact,
} from '@passos/domain';

export class IdentityDirectory {
  readonly #identities = new Map<string, Identity>();

  captureAccountless(input: {
    readonly tenantId: string;
    readonly displayName: string;
    readonly contact: IdentityContact;
    readonly purpose: string;
  }): Identity {
    if (input.contact.email === undefined && input.contact.phone === undefined) {
      throw new Error('VISITOR_CONTACT_REQUIRED');
    }
    const identity = createIdentity({
      id: randomUUID(),
      tenantId: input.tenantId,
      kind: 'person',
      displayName: input.displayName,
      contact: classifiedValue(input.contact, 'confidential', input.purpose),
      accountRequired: false,
      lifecycle: 'active',
    });
    this.#identities.set(identity.id, identity);
    return identity;
  }

  get(tenantId: string, identityId: string): Identity {
    const identity = this.#identities.get(identityId);
    if (identity?.tenantId !== tenantId) throw new Error('IDENTITY_NOT_FOUND');
    return identity;
  }

  search(tenantId: string, query: string): readonly Identity[] {
    const normalized = query.trim().toLocaleLowerCase('en');
    if (normalized.length < 2) return [];
    return [...this.#identities.values()].filter((identity) => {
      if (identity.tenantId !== tenantId || identity.lifecycle !== 'active') return false;
      const contact = identity.contact.value;
      return [identity.displayName, contact.email, contact.phone]
        .filter((value): value is string => value !== undefined)
        .some((value) => value.toLocaleLowerCase('en').includes(normalized));
    });
  }
}
