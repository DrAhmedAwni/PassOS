import type { ConfigurationStatus } from '../configuration/models.js';

export interface AccessPolicy {
  readonly id: string;
  readonly tenantId: string;
  readonly scopeId: string;
  readonly ownerId: string;
  readonly lifecycle: 'draft' | 'active' | 'inactive' | 'archived';
  readonly activeVersionId?: string;
}

export interface PolicyVersion {
  readonly id: string;
  readonly policyId: string;
  readonly tenantId: string;
  readonly rules: Readonly<Record<string, unknown>>;
  readonly precedence: number;
  readonly status: ConfigurationStatus;
  readonly version: number;
}

export interface ReasonCode {
  readonly code: string;
  readonly outcome: 'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';
  readonly messages: Readonly<{ en: string; ar: string }>;
  readonly recovery?: string;
  readonly disclosure: 'public' | 'operator' | 'privileged';
  readonly lifecycle: 'active' | 'inactive';
}

export function reasonCode(input: ReasonCode): ReasonCode {
  if (!/^[A-Z][A-Z0-9_]{2,63}$/u.test(input.code)) throw new Error('INVALID_REASON_CODE');
  if (input.messages.en.trim().length === 0 || input.messages.ar.trim().length === 0) {
    throw new Error('REASON_LOCALIZATION_REQUIRED');
  }
  return Object.freeze({ ...input, messages: Object.freeze({ ...input.messages }) });
}
