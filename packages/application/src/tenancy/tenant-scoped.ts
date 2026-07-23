export interface TenantOwnedRecord {
  readonly id: string;
  readonly tenantId: string;
}

export function assertTenantScope(expectedTenantId: string, actualTenantId: string): void {
  if (expectedTenantId.length === 0 || expectedTenantId !== actualTenantId) {
    throw new Error('TENANT_SCOPE_MISMATCH');
  }
}

export function filterTenantRecords<T extends TenantOwnedRecord>(
  records: readonly T[],
  verifiedTenantId: string,
  predicate: (record: T) => boolean = () => true,
): readonly T[] {
  if (verifiedTenantId.length === 0) {
    throw new Error('TENANT_CONTEXT_REQUIRED');
  }
  return records.filter((record) => record.tenantId === verifiedTenantId && predicate(record));
}

export class InMemoryTenantRepository<T extends TenantOwnedRecord> {
  readonly #records: T[];

  constructor(seed: readonly T[] = []) {
    this.#records = [...seed];
  }

  findById(verifiedTenantId: string, id: string): T | undefined {
    return this.#records.find((record) => record.tenantId === verifiedTenantId && record.id === id);
  }

  list(verifiedTenantId: string): readonly T[] {
    return filterTenantRecords(this.#records, verifiedTenantId);
  }

  save(verifiedTenantId: string, record: T): T {
    assertTenantScope(verifiedTenantId, record.tenantId);
    const duplicate = this.#records.find(
      (candidate) => candidate.tenantId === verifiedTenantId && candidate.id === record.id,
    );
    if (duplicate !== undefined) {
      throw new Error('RECORD_ALREADY_EXISTS');
    }
    this.#records.push(record);
    return record;
  }
}
