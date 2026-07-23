import { randomUUID } from 'node:crypto';

export type PrivacyClassification = 'public' | 'internal' | 'confidential-personal' | 'restricted';
export type PrivacyAction = 'retain' | 'mask' | 'export' | 'correct' | 'anonymize' | 'delete';

export interface PrivacyRecord {
  id: string;
  tenantId: string;
  dataClass: string;
  classification: PrivacyClassification;
  subjectReference?: string;
  fields: Readonly<Record<string, unknown>>;
  createdAt: string;
  expiresAt?: string;
  anonymizedAt?: string;
  deletedAt?: string;
}

export interface LegalHold {
  id: string;
  tenantId: string;
  caseReference: string;
  dataClasses: readonly string[];
  recordIds: readonly string[];
  purpose: string;
  reviewAt: string;
  status: 'active' | 'released';
}

export interface PrivacyAuthority {
  actorId: string;
  tenantId: string;
  permissions: readonly string[];
  stepUpAt?: string;
}

export class InMemoryPrivacyRepository {
  readonly records = new Map<string, PrivacyRecord>();
  readonly holds = new Map<string, LegalHold>();
  readonly actions: {
    id: string;
    tenantId: string;
    actorId: string;
    action: PrivacyAction | 'hold:create' | 'hold:release';
    recordId?: string;
    occurredAt: string;
  }[] = [];
}

export class PrivacyLifecycleService {
  constructor(private readonly repository: InMemoryPrivacyRepository) {}

  save(record: PrivacyRecord) {
    if (record.classification === 'restricted' && containsSecret(record.fields))
      throw new Error('PRIVACY_SECRET_PERSISTENCE_DENIED');
    const saved = Object.freeze({ ...record, fields: Object.freeze({ ...record.fields }) });
    this.repository.records.set(record.id, saved);
    return saved;
  }

  mask(record: PrivacyRecord, reveal: readonly string[] = []) {
    const fields = Object.fromEntries(
      Object.entries(record.fields).map(([key, value]) => [
        key,
        reveal.includes(key) ? value : maskValue(key, value),
      ]),
    );
    return Object.freeze({ ...record, fields: Object.freeze(fields) });
  }

  export(authority: PrivacyAuthority, recordIds: readonly string[], now: string) {
    this.authorize(authority, 'privacy:export', now, true);
    const records = recordIds.map((id) => this.requireScoped(authority.tenantId, id));
    for (const record of records) this.audit(authority, 'export', now, record.id);
    return Object.freeze({
      id: randomUUID(),
      tenantId: authority.tenantId,
      records: Object.freeze(records.map((record) => this.mask(record))),
      expiresAt: new Date(Date.parse(now) + 24 * 3_600_000).toISOString(),
    });
  }

  correct(
    authority: PrivacyAuthority,
    recordId: string,
    fields: Readonly<Record<string, unknown>>,
    now: string,
  ) {
    this.authorize(authority, 'privacy:correct', now, false);
    const current = this.requireScoped(authority.tenantId, recordId);
    const updated = this.save({ ...current, fields: { ...current.fields, ...fields } });
    this.audit(authority, 'correct', now, recordId);
    return updated;
  }

  createHold(
    authority: PrivacyAuthority,
    input: Omit<LegalHold, 'id' | 'tenantId' | 'status'>,
    now: string,
  ) {
    this.authorize(authority, 'privacy:hold', now, true);
    if (
      !input.purpose.trim() ||
      !input.caseReference.trim() ||
      Date.parse(input.reviewAt) <= Date.parse(now)
    )
      throw new Error('LEGAL_HOLD_INVALID');
    const hold: LegalHold = Object.freeze({
      id: randomUUID(),
      tenantId: authority.tenantId,
      ...input,
      dataClasses: Object.freeze([...input.dataClasses]),
      recordIds: Object.freeze([...input.recordIds]),
      status: 'active',
    });
    this.repository.holds.set(hold.id, hold);
    this.audit(authority, 'hold:create', now);
    return hold;
  }

  releaseHold(authority: PrivacyAuthority, holdId: string, now: string) {
    this.authorize(authority, 'privacy:hold', now, true);
    const hold = this.repository.holds.get(holdId);
    if (!hold || hold.tenantId !== authority.tenantId) throw new Error('LEGAL_HOLD_NOT_FOUND');
    const released: LegalHold = Object.freeze({ ...hold, status: 'released' });
    this.repository.holds.set(holdId, released);
    this.audit(authority, 'hold:release', now);
    return released;
  }

  disposeDue(tenantId: string, now: string) {
    const due = [...this.repository.records.values()].filter(
      (record) =>
        record.tenantId === tenantId &&
        record.expiresAt !== undefined &&
        record.expiresAt <= now &&
        !record.deletedAt &&
        !record.anonymizedAt &&
        !this.held(record),
    );
    return due.map((record) => {
      const restrictedEvidence =
        record.dataClass.includes('audit') || record.dataClass.includes('movement');
      const updated: PrivacyRecord = Object.freeze(
        restrictedEvidence
          ? {
              ...record,
              fields: Object.freeze({ retainedEvidenceReference: record.id }),
              subjectReference: undefined,
              anonymizedAt: now,
            }
          : {
              ...record,
              fields: Object.freeze({}),
              subjectReference: undefined,
              deletedAt: now,
            },
      );
      this.repository.records.set(record.id, updated);
      this.repository.actions.push({
        id: randomUUID(),
        tenantId,
        actorId: 'privacy-lifecycle-worker',
        action: restrictedEvidence ? 'anonymize' : 'delete',
        recordId: record.id,
        occurredAt: now,
      });
      return updated;
    });
  }

  private held(record: PrivacyRecord) {
    return [...this.repository.holds.values()].some(
      (hold) =>
        hold.status === 'active' &&
        hold.tenantId === record.tenantId &&
        (hold.recordIds.includes(record.id) || hold.dataClasses.includes(record.dataClass)),
    );
  }

  private requireScoped(tenantId: string, id: string) {
    const record = this.repository.records.get(id);
    if (!record || record.tenantId !== tenantId) throw new Error('PRIVACY_RECORD_NOT_FOUND');
    return record;
  }

  private authorize(authority: PrivacyAuthority, permission: string, now: string, stepUp: boolean) {
    if (!authority.permissions.includes(permission)) throw new Error('PRIVACY_AUTHORITY_REQUIRED');
    if (
      stepUp &&
      (!authority.stepUpAt || Date.parse(authority.stepUpAt) < Date.parse(now) - 10 * 60_000)
    )
      throw new Error('PRIVACY_STEP_UP_REQUIRED');
  }

  private audit(
    authority: PrivacyAuthority,
    action: PrivacyAction | 'hold:create' | 'hold:release',
    now: string,
    recordId?: string,
  ) {
    this.repository.actions.push({
      id: randomUUID(),
      tenantId: authority.tenantId,
      actorId: authority.actorId,
      action,
      ...(recordId ? { recordId } : {}),
      occurredAt: now,
    });
  }
}

function containsSecret(fields: Readonly<Record<string, unknown>>) {
  return Object.keys(fields).some((key) => /password|token|secret|private.?key/i.test(key));
}

function maskValue(key: string, value: unknown) {
  if (typeof value !== 'string') return value;
  if (/phone/i.test(key))
    return value.length <= 4 ? '****' : `${'*'.repeat(value.length - 4)}${value.slice(-4)}`;
  if (/email/i.test(key)) {
    const [, domain = ''] = value.split('@');
    return `***@${domain}`;
  }
  if (/name|identifier|subject/i.test(key)) return '***';
  return value;
}
