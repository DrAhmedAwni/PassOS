export type SupportSessionStatus =
  'requested' | 'approved' | 'active' | 'expired' | 'revoked' | 'ended';

export interface SupportSession {
  id: string;
  tenantId: string;
  platformActorId: string;
  purpose: string;
  scope: readonly string[];
  allowedActions: readonly string[];
  requestedAt: string;
  expiresAt: string;
  status: SupportSessionStatus;
  approvedBy?: string;
  approvedAt?: string;
  endedAt?: string;
  endReason?: string;
}

export interface SupportAuthority {
  platformActorId: string;
  platformPermissions: readonly string[];
  stepUpAt?: string;
}
