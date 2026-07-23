export type SyntheticPersonaRole =
  | 'platform-operator'
  | 'tenant-administrator'
  | 'organization-administrator'
  | 'host'
  | 'approver'
  | 'auditor'
  | 'guard'
  | 'visitor';

export interface SyntheticPersona {
  readonly id: string;
  readonly role: SyntheticPersonaRole;
  readonly displayName: string;
  readonly email?: string;
}

export function createSyntheticPersonas(): readonly SyntheticPersona[] {
  const roles: readonly SyntheticPersonaRole[] = [
    'platform-operator',
    'tenant-administrator',
    'organization-administrator',
    'host',
    'approver',
    'auditor',
    'guard',
    'visitor',
  ];
  return roles.map((role, index) => ({
    id: `synthetic-persona-${String(index + 1)}`,
    role,
    displayName: `Synthetic ${role}`,
    ...(role === 'visitor' ? {} : { email: `${role}@example.test` }),
  }));
}
