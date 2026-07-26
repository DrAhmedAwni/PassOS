import { Inject, Injectable } from '@nestjs/common';
import type { CredentialTokenService } from '@passos/application';
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface InvitationRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  host_identity_id: string;
  visitor_identity_id: string;
  site_id: string;
  access_point_id: string | null;
  valid_from: Date;
  valid_until: Date;
  status: string;
}

interface PassRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  invitation_id: string;
  host_identity_id: string | null;
  visitor_identity_id: string;
  site_id: string;
  access_point_id: string | null;
  template_version: string;
  valid_from: Date;
  valid_until: Date;
  directions: ('entry' | 'exit')[];
  status: string;
  usage_limit: number;
  usage_count: number;
  active_credential_id: string | null;
  version: number;
  created_at: Date;
}

interface PublicLinkRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  pass_id: string;
  status: string;
  expires_at: Date;
}

interface SecretRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  ciphertext: string;
  initialization_vector: string;
  authentication_tag: string;
  key_profile_id: string;
  expires_at: Date;
}

interface CredentialStatusRow extends QueryResultRow {
  status: string;
  usage_limit: number;
  usage_count: number;
}

export interface IssuedPass {
  pass: ReturnType<typeof passFrom>;
  credential: { id: string; status: string; credentialVersion: number };
  credentialPresentation: string;
  publicLinkToken: string;
  notificationIntent: {
    id: string;
    status: string;
    channel: 'email' | 'sms';
  };
}

export interface PassAuthority {
  tenantId: string;
  actorId: string;
  permissions: readonly string[];
  organizationIds: readonly string[];
}

@Injectable()
export class PostgresPassService {
  readonly #key = deliverySecretKey();
  readonly #keyProfileId = process.env.PASSOS_DELIVERY_SECRET_KEY_PROFILE_ID ?? 'delivery-local-v1';

  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async issue(
    tokens: CredentialTokenService,
    input: {
      tenantId: string;
      invitationId: string;
      idempotencyKey: string;
      actorId: string;
      correlationId: string;
      now?: Date;
    },
  ): Promise<IssuedPass> {
    return this.transaction(async (client) => {
      const existing = await one<
        SecretRow & {
          pass_id: string;
        }
      >(
        client,
        `SELECT secret.*,operation.pass_id
         FROM pass_issue_operations operation
         JOIN delivery_secrets secret
           ON secret.tenant_id=operation.tenant_id
          AND secret.id=operation.delivery_secret_id
         WHERE operation.tenant_id=$1 AND operation.idempotency_key=$2`,
        [input.tenantId, input.idempotencyKey],
      );
      if (existing !== undefined) {
        const pass = await this.pass(client, input.tenantId, existing.pass_id);
        const material = decryptSecret(existing, this.#key, this.#keyProfileId);
        const notificationIntent = await requiredNotificationIntent(
          client,
          input.tenantId,
          existing.id,
        );
        return {
          pass: passFrom(pass),
          credential: material.credential,
          credentialPresentation: material.credentialPresentation,
          publicLinkToken: material.publicLinkToken,
          notificationIntent,
        };
      }
      const invitation = await one<InvitationRow>(
        client,
        `SELECT * FROM invitations WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.tenantId, input.invitationId],
      );
      if (invitation === undefined || invitation.status !== 'authorized') {
        throw new Error('PASS_ISSUANCE_NOT_ALLOWED');
      }
      const now = input.now ?? new Date();
      if (invitation.valid_until.getTime() <= now.getTime()) {
        throw new Error('PASS_WINDOW_EXPIRED');
      }
      const prior = await one(
        client,
        `SELECT id FROM passes WHERE tenant_id=$1 AND invitation_id=$2`,
        [input.tenantId, input.invitationId],
      );
      if (prior !== undefined) throw new Error('PASS_ALREADY_ISSUED');
      const passId = randomUUID();
      const credentialId = randomUUID();
      const linkId = randomUUID();
      const credentialMaterial = tokens.generate(input.tenantId, 'credential');
      const linkMaterial = tokens.generate(input.tenantId, 'public-link');
      const status = invitation.valid_from.getTime() > now.getTime() ? 'not-yet-valid' : 'active';
      await client.query(
        `INSERT INTO passes
          (id,tenant_id,organization_id,invitation_id,host_identity_id,
           visitor_identity_id,site_id,access_point_id,template_version,
           valid_from,valid_until,directions,status,usage_limit,usage_count,
           active_credential_id,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'visitor-pass-v1',$9,$10,
                 ARRAY['entry','exit'],$11,2,0,$12,$13)`,
        [
          passId,
          input.tenantId,
          invitation.organization_id,
          invitation.id,
          invitation.host_identity_id,
          invitation.visitor_identity_id,
          invitation.site_id,
          invitation.access_point_id,
          invitation.valid_from,
          invitation.valid_until,
          status,
          credentialId,
          now.toISOString(),
        ],
      );
      await client.query(
        `INSERT INTO qr_credentials
          (id,tenant_id,pass_id,credential_version,lookup_digest,global_lookup_digest,
           key_profile_id,
           valid_from,valid_until,status,usage_limit,usage_count,issued_at)
         VALUES ($1,$2,$3,1,$4,$5,$6,$7,$8,'active',2,0,$9)`,
        [
          credentialId,
          input.tenantId,
          passId,
          credentialMaterial.lookupDigest,
          digest(credentialMaterial.token),
          credentialMaterial.keyProfileId,
          invitation.valid_from,
          invitation.valid_until,
          now.toISOString(),
        ],
      );
      await client.query(
        `INSERT INTO public_pass_links
          (id,tenant_id,pass_id,lookup_digest,global_lookup_digest,key_profile_id,
           status,expires_at,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,'active',$7,$8)`,
        [
          linkId,
          input.tenantId,
          passId,
          linkMaterial.lookupDigest,
          digest(linkMaterial.token),
          linkMaterial.keyProfileId,
          new Date(invitation.valid_until.getTime() + 86_400_000).toISOString(),
          now.toISOString(),
        ],
      );
      const secretId = randomUUID();
      const material = {
        credential: { id: credentialId, status: 'active', credentialVersion: 1 },
        credentialPresentation: credentialMaterial.token,
        publicLinkToken: linkMaterial.token,
      };
      const encrypted = encryptSecret(material, this.#key);
      await client.query(
        `INSERT INTO delivery_secrets
          (id,tenant_id,ciphertext,initialization_vector,authentication_tag,
           key_profile_id,purpose,expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,'pass-delivery',$7)`,
        [
          secretId,
          input.tenantId,
          encrypted.ciphertext,
          encrypted.initializationVector,
          encrypted.authenticationTag,
          this.#keyProfileId,
          new Date(invitation.valid_until.getTime() + 86_400_000).toISOString(),
        ],
      );
      const notificationIntent = await queueDelivery(client, {
        tenantId: input.tenantId,
        passId,
        visitorIdentityId: invitation.visitor_identity_id,
        deliverySecretId: secretId,
        idempotencyKey: `${input.idempotencyKey}:delivery`,
        correlationId: input.correlationId,
        occurredAt: now.toISOString(),
      });
      await client.query(
        `INSERT INTO pass_issue_operations
          (tenant_id,idempotency_key,pass_id,delivery_secret_id)
         VALUES ($1,$2,$3,$4)`,
        [input.tenantId, input.idempotencyKey, passId, secretId],
      );
      await passEvidence(client, {
        tenantId: input.tenantId,
        passId,
        actorId: input.actorId,
        action: 'pass.issued',
        correlationId: input.correlationId,
        afterStatus: status,
        occurredAt: now.toISOString(),
      });
      const pass = await this.pass(client, input.tenantId, passId);
      return {
        pass: passFrom(pass),
        ...material,
        notificationIntent,
      };
    });
  }

  async openPublicPass(input: { linkToken: string; clientKey: string; locale: 'ar' | 'en' }) {
    if (!/^[A-Za-z0-9_-]{43}$/u.test(input.linkToken)) {
      throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
    }
    return this.transaction(async (client) => {
      await consumeRateLimit(client, input.clientKey, input.linkToken);
      const link = await one<PublicLinkRow>(
        client,
        `SELECT id,tenant_id,pass_id,status,expires_at
         FROM public_pass_links
         WHERE global_lookup_digest=$1 FOR UPDATE`,
        [digest(input.linkToken)],
      );
      if (
        link === undefined ||
        link.status !== 'active' ||
        link.expires_at.getTime() <= Date.now()
      ) {
        throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
      }
      const pass = await this.pass(client, link.tenant_id, link.pass_id);
      let status = pass.status;
      if (
        ['active', 'not-yet-valid', 'pending'].includes(status) &&
        pass.valid_until.getTime() <= Date.now()
      ) {
        status = 'expired';
        await client.query(
          `UPDATE passes SET status='expired',version=version+1,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [pass.tenant_id, pass.id],
        );
        await client.query(
          `UPDATE qr_credentials SET status='expired',revoked_at=now()
           WHERE tenant_id=$1 AND pass_id=$2 AND status='active'`,
          [pass.tenant_id, pass.id],
        );
      } else if (status === 'not-yet-valid' && pass.valid_from.getTime() <= Date.now()) {
        status = 'active';
        await client.query(
          `UPDATE passes SET status='active',version=version+1,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [pass.tenant_id, pass.id],
        );
      }
      const credential =
        pass.active_credential_id === null
          ? undefined
          : await one<CredentialStatusRow>(
              client,
              `SELECT status,usage_limit,usage_count FROM qr_credentials
               WHERE tenant_id=$1 AND id=$2`,
              [pass.tenant_id, pass.active_credential_id],
            );
      const acknowledgmentVersion = 'visitor-instructions-v1';
      const acknowledgment = await one(
        client,
        `SELECT id FROM pass_acknowledgments
         WHERE tenant_id=$1 AND pass_id=$2 AND acknowledgment_version=$3`,
        [pass.tenant_id, pass.id, acknowledgmentVersion],
      );
      return {
        passId: pass.id,
        reference: `PASS-${pass.id.slice(-6).toUpperCase()}`,
        status,
        locale: input.locale,
        validFrom: pass.valid_from.toISOString(),
        validUntil: pass.valid_until.toISOString(),
        siteId: pass.site_id,
        ...(pass.access_point_id === null ? {} : { accessPointId: pass.access_point_id }),
        qrUsable:
          status === 'active' &&
          credential?.status === 'active' &&
          credential.usage_count < credential.usage_limit,
        acknowledgmentVersion,
        acknowledged: acknowledgment !== undefined,
      };
    });
  }

  async acknowledge(input: {
    linkToken: string;
    acknowledgmentVersion: string;
    locale: 'ar' | 'en';
  }) {
    if (
      !/^[A-Za-z0-9_-]{43}$/u.test(input.linkToken) ||
      !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u.test(input.acknowledgmentVersion)
    ) {
      throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
    }
    return this.transaction(async (client) => {
      const link = await one<PublicLinkRow>(
        client,
        `SELECT id,tenant_id,pass_id,status,expires_at FROM public_pass_links
         WHERE global_lookup_digest=$1 FOR UPDATE`,
        [digest(input.linkToken)],
      );
      if (
        link === undefined ||
        link.status !== 'active' ||
        link.expires_at.getTime() <= Date.now()
      ) {
        throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
      }
      const id = randomUUID();
      const result = await client.query<{
        id: string;
        tenant_id: string;
        pass_id: string;
        acknowledgment_version: string;
        locale: 'ar' | 'en';
        acknowledged_at: Date;
      }>(
        `INSERT INTO pass_acknowledgments
          (id,tenant_id,pass_id,acknowledgment_version,locale,acknowledged_at)
         VALUES ($1,$2,$3,$4,$5,now())
         ON CONFLICT (tenant_id,pass_id,acknowledgment_version)
         DO UPDATE SET locale=pass_acknowledgments.locale
         RETURNING *`,
        [id, link.tenant_id, link.pass_id, input.acknowledgmentVersion, input.locale],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
      return {
        id: row.id,
        tenantId: row.tenant_id,
        passId: row.pass_id,
        acknowledgmentVersion: row.acknowledgment_version,
        locale: row.locale,
        acknowledgedAt: row.acknowledged_at.toISOString(),
      };
    });
  }

  async replaceCredential(
    tokens: CredentialTokenService,
    authority: PassAuthority,
    input: {
      passId: string;
      idempotencyKey: string;
      correlationId: string;
    },
  ): Promise<IssuedPass> {
    authorizeManager(authority, true);
    if (input.idempotencyKey.length < 16 || input.idempotencyKey.length > 128) {
      throw new Error('PASS_CHANGE_INVALID');
    }
    return this.transaction(async (client) => {
      const existing = await one<SecretRow & { pass_id: string }>(
        client,
        `SELECT secret.*,operation.pass_id
         FROM pass_issue_operations operation
         JOIN delivery_secrets secret
           ON secret.tenant_id=operation.tenant_id
          AND secret.id=operation.delivery_secret_id
         WHERE operation.tenant_id=$1 AND operation.idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (existing !== undefined) {
        if (existing.pass_id !== input.passId) throw new Error('IDEMPOTENCY_CONFLICT');
        const pass = await this.pass(client, authority.tenantId, input.passId);
        authorizeOrganization(authority, pass.organization_id);
        const material = decryptSecret(existing, this.#key, this.#keyProfileId);
        return {
          pass: passFrom(pass),
          ...material,
          notificationIntent: await requiredNotificationIntent(
            client,
            authority.tenantId,
            existing.id,
          ),
        };
      }
      const pass = await this.lockPass(client, authority.tenantId, input.passId);
      authorizeOrganization(authority, pass.organization_id);
      if (!['active', 'not-yet-valid'].includes(pass.status)) {
        throw new Error('PASS_CHANGE_NOT_ALLOWED');
      }
      const current = await one<{ id: string; credential_version: number }>(
        client,
        `SELECT id,credential_version FROM qr_credentials
         WHERE tenant_id=$1 AND pass_id=$2 AND status='active' FOR UPDATE`,
        [authority.tenantId, pass.id],
      );
      if (current === undefined) throw new Error('PASS_CREDENTIAL_NOT_AVAILABLE');
      const now = new Date();
      const credentialId = randomUUID();
      const linkId = randomUUID();
      const credentialVersion = current.credential_version + 1;
      const credentialMaterial = tokens.generate(authority.tenantId, 'credential');
      const linkMaterial = tokens.generate(authority.tenantId, 'public-link');
      await client.query(
        `UPDATE qr_credentials
         SET status='replaced',revoked_at=$3,invalidation_reason='credential-reissued',
             lifecycle_changed_at=$3
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, current.id, now],
      );
      await client.query(
        `INSERT INTO qr_credentials
          (id,tenant_id,pass_id,credential_version,lookup_digest,global_lookup_digest,
           key_profile_id,
           valid_from,valid_until,status,usage_limit,usage_count,issued_at,
           replaces_credential_id,lifecycle_changed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'active',$10,0,$11,$12,$11)`,
        [
          credentialId,
          authority.tenantId,
          pass.id,
          credentialVersion,
          credentialMaterial.lookupDigest,
          digest(credentialMaterial.token),
          credentialMaterial.keyProfileId,
          pass.valid_from,
          pass.valid_until,
          Math.max(1, pass.usage_limit - pass.usage_count),
          now,
          current.id,
        ],
      );
      await client.query(
        `UPDATE qr_credentials
         SET replaced_by_credential_id=$3
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, current.id, credentialId],
      );
      await client.query(
        `UPDATE public_pass_links
         SET status='revoked',revoked_at=$3
         WHERE tenant_id=$1 AND pass_id=$2 AND status='active'`,
        [authority.tenantId, pass.id, now],
      );
      await client.query(
        `INSERT INTO public_pass_links
          (id,tenant_id,pass_id,lookup_digest,global_lookup_digest,key_profile_id,
           status,expires_at,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,'active',$7,$8)`,
        [
          linkId,
          authority.tenantId,
          pass.id,
          linkMaterial.lookupDigest,
          digest(linkMaterial.token),
          linkMaterial.keyProfileId,
          new Date(pass.valid_until.getTime() + 86_400_000),
          now,
        ],
      );
      const secretId = randomUUID();
      const material = {
        credential: { id: credentialId, status: 'active', credentialVersion },
        credentialPresentation: credentialMaterial.token,
        publicLinkToken: linkMaterial.token,
      };
      const encrypted = encryptSecret(material, this.#key);
      await client.query(
        `INSERT INTO delivery_secrets
          (id,tenant_id,ciphertext,initialization_vector,authentication_tag,
           key_profile_id,purpose,expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,'pass-delivery',$7)`,
        [
          secretId,
          authority.tenantId,
          encrypted.ciphertext,
          encrypted.initializationVector,
          encrypted.authenticationTag,
          this.#keyProfileId,
          new Date(pass.valid_until.getTime() + 86_400_000),
        ],
      );
      await client.query(
        `INSERT INTO pass_issue_operations
          (tenant_id,idempotency_key,pass_id,delivery_secret_id)
         VALUES ($1,$2,$3,$4)`,
        [authority.tenantId, input.idempotencyKey, pass.id, secretId],
      );
      const notificationIntent = await queueDelivery(client, {
        tenantId: authority.tenantId,
        passId: pass.id,
        visitorIdentityId: pass.visitor_identity_id,
        deliverySecretId: secretId,
        idempotencyKey: `${input.idempotencyKey}:delivery`,
        correlationId: input.correlationId,
        occurredAt: now.toISOString(),
      });
      await client.query(
        `UPDATE passes
         SET active_credential_id=$3,version=version+1,updated_at=$4
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, pass.id, credentialId, now],
      );
      await passEvidence(client, {
        tenantId: authority.tenantId,
        passId: pass.id,
        actorId: authority.actorId,
        action: 'pass.credential-reissued',
        correlationId: input.correlationId,
        beforeStatus: pass.status,
        afterStatus: pass.status,
        reason: 'credential reissued',
        effectiveAuthority: 'pass.manage',
        occurredAt: now.toISOString(),
      });
      return {
        pass: passFrom(await this.pass(client, authority.tenantId, pass.id)),
        ...material,
        notificationIntent,
      };
    });
  }

  async list(authority: PassAuthority) {
    authorizeManager(authority, false);
    const scopedOrganizations = authority.permissions.includes('*')
      ? []
      : authority.organizationIds.filter((id) => id !== '*');
    const result = await this.pool.query<PassRow>(
      `SELECT * FROM passes
       WHERE tenant_id=$1
         AND (cardinality($2::uuid[])=0 OR organization_id=ANY($2::uuid[]))
       ORDER BY created_at DESC,id DESC LIMIT 500`,
      [authority.tenantId, scopedOrganizations],
    );
    return result.rows.map(passFrom);
  }

  async get(authority: PassAuthority, passId: string) {
    authorizeManager(authority, false);
    const pass = await this.pass(this.pool, authority.tenantId, passId);
    authorizeOrganization(authority, pass.organization_id);
    return passFrom(pass);
  }

  async history(authority: PassAuthority, passId: string) {
    await this.get(authority, passId);
    const result = await this.pool.query<{
      id: string;
      action: string;
      actor_id: string;
      effective_authority: string;
      reason: string | null;
      before_status: string | null;
      after_status: string;
      occurred_at: Date;
      correlation_id: string;
    }>(
      `SELECT id::text,action,actor_id,effective_authority,reason,before_status,
              after_status,occurred_at,correlation_id
       FROM pass_audit_evidence
       WHERE tenant_id=$1 AND pass_id=$2
       ORDER BY occurred_at,id`,
      [authority.tenantId, passId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      action: row.action,
      actorId: row.actor_id,
      effectiveAuthority: row.effective_authority,
      ...(row.reason === null ? {} : { reason: row.reason }),
      ...(row.before_status === null ? {} : { beforeStatus: row.before_status }),
      afterStatus: row.after_status,
      occurredAt: row.occurred_at.toISOString(),
      correlationId: row.correlation_id,
    }));
  }

  async revoke(
    authority: PassAuthority,
    input: {
      passId: string;
      expectedVersion: number;
      reason: string;
      idempotencyKey: string;
      correlationId: string;
    },
  ) {
    authorizeManager(authority, true);
    validateChange(input);
    return this.transaction(async (client) => {
      const prior = await one<{ pass_id: string }>(
        client,
        `SELECT pass_id FROM pass_lifecycle_transitions
         WHERE tenant_id=$1 AND idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (prior !== undefined) {
        return passFrom(await this.pass(client, authority.tenantId, prior.pass_id));
      }
      const pass = await this.lockPass(client, authority.tenantId, input.passId);
      authorizeOrganization(authority, pass.organization_id);
      if (pass.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
      if (['revoked', 'expired', 'fully-used', 'cancelled', 'archived'].includes(pass.status)) {
        throw new Error('PASS_CHANGE_NOT_ALLOWED');
      }
      const now = new Date().toISOString();
      await client.query(
        `UPDATE passes
         SET status='revoked',version=version+1,last_transition_reason=$3,
             lifecycle_changed_at=$4,updated_at=$4
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, pass.id, input.reason.trim(), now],
      );
      await client.query(
        `UPDATE qr_credentials
         SET status='revoked',revoked_at=$3,invalidation_reason=$4,
             lifecycle_changed_at=$3
         WHERE tenant_id=$1 AND pass_id=$2 AND status='active'`,
        [authority.tenantId, pass.id, now, input.reason.trim()],
      );
      await client.query(
        `UPDATE public_pass_links
         SET status='revoked',revoked_at=$3
         WHERE tenant_id=$1 AND pass_id=$2 AND status='active'`,
        [authority.tenantId, pass.id, now],
      );
      await lifecycleTransition(client, authority, {
        pass,
        toStatus: 'revoked',
        ...input,
        occurredAt: now,
      });
      await passEvidence(client, {
        tenantId: authority.tenantId,
        passId: pass.id,
        actorId: authority.actorId,
        action: 'pass.revoked',
        correlationId: input.correlationId,
        beforeStatus: pass.status,
        afterStatus: 'revoked',
        reason: input.reason.trim(),
        effectiveAuthority: 'pass.manage',
        occurredAt: now,
      });
      return passFrom(await this.pass(client, authority.tenantId, pass.id));
    });
  }

  async reschedule(
    authority: PassAuthority,
    input: {
      passId: string;
      expectedVersion: number;
      reason: string;
      idempotencyKey: string;
      correlationId: string;
      validFrom: string;
      validUntil: string;
      siteId: string;
      accessPointId?: string;
    },
  ) {
    authorizeManager(authority, true);
    validateChange(input);
    const validFrom = new Date(input.validFrom);
    const validUntil = new Date(input.validUntil);
    if (
      !Number.isFinite(validFrom.getTime()) ||
      !Number.isFinite(validUntil.getTime()) ||
      validUntil <= validFrom ||
      validUntil.getTime() <= Date.now()
    ) {
      throw new Error('PASS_WINDOW_INVALID');
    }
    return this.transaction(async (client) => {
      const prior = await one<{ pass_id: string }>(
        client,
        `SELECT pass_id FROM pass_lifecycle_transitions
         WHERE tenant_id=$1 AND idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (prior !== undefined) {
        return passFrom(await this.pass(client, authority.tenantId, prior.pass_id));
      }
      const pass = await this.lockPass(client, authority.tenantId, input.passId);
      authorizeOrganization(authority, pass.organization_id);
      if (pass.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
      if (!['active', 'not-yet-valid', 'pending'].includes(pass.status)) {
        throw new Error('PASS_CHANGE_NOT_ALLOWED');
      }
      await validatePassDestination(
        client,
        authority.tenantId,
        pass.organization_id,
        input.siteId,
        input.accessPointId,
      );
      const now = new Date().toISOString();
      const nextStatus = validFrom.getTime() > Date.now() ? 'not-yet-valid' : 'active';
      await client.query(
        `UPDATE passes
         SET site_id=$3,access_point_id=$4,valid_from=$5,valid_until=$6,
             status=$7,version=version+1,last_transition_reason=$8,
             lifecycle_changed_at=$9,updated_at=$9
         WHERE tenant_id=$1 AND id=$2`,
        [
          authority.tenantId,
          pass.id,
          input.siteId,
          input.accessPointId ?? null,
          validFrom,
          validUntil,
          nextStatus,
          input.reason.trim(),
          now,
        ],
      );
      await client.query(
        `UPDATE qr_credentials
         SET valid_from=$3,valid_until=$4,lifecycle_changed_at=$5
         WHERE tenant_id=$1 AND pass_id=$2 AND status='active'`,
        [authority.tenantId, pass.id, validFrom, validUntil, now],
      );
      await client.query(
        `UPDATE public_pass_links
         SET expires_at=$3
         WHERE tenant_id=$1 AND pass_id=$2 AND status='active'`,
        [authority.tenantId, pass.id, new Date(validUntil.getTime() + 86_400_000)],
      );
      await lifecycleTransition(client, authority, {
        pass,
        toStatus: nextStatus,
        ...input,
        occurredAt: now,
      });
      await passEvidence(client, {
        tenantId: authority.tenantId,
        passId: pass.id,
        actorId: authority.actorId,
        action: 'pass.rescheduled',
        correlationId: input.correlationId,
        beforeStatus: pass.status,
        afterStatus: nextStatus,
        reason: input.reason.trim(),
        effectiveAuthority: 'pass.manage',
        occurredAt: now,
      });
      return passFrom(await this.pass(client, authority.tenantId, pass.id));
    });
  }

  private async pass(
    queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
    tenantId: string,
    passId: string,
  ): Promise<PassRow> {
    const row = await one<PassRow>(queryable, `SELECT * FROM passes WHERE tenant_id=$1 AND id=$2`, [
      tenantId,
      passId,
    ]);
    if (row === undefined) throw new Error('PASS_NOT_AVAILABLE');
    return row;
  }

  private async lockPass(client: PoolClient, tenantId: string, passId: string): Promise<PassRow> {
    const row = await one<PassRow>(
      client,
      `SELECT * FROM passes WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
      [tenantId, passId],
    );
    if (row === undefined) throw new Error('PASS_NOT_AVAILABLE');
    return row;
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

async function queueDelivery(
  client: PoolClient,
  input: {
    tenantId: string;
    passId: string;
    visitorIdentityId: string;
    deliverySecretId: string;
    idempotencyKey: string;
    correlationId: string;
    occurredAt: string;
  },
): Promise<{ id: string; status: string; channel: 'email' | 'sms' }> {
  const identity = await one<{ contact: { email?: unknown; phone?: unknown } }>(
    client,
    `SELECT contact FROM identities WHERE tenant_id=$1 AND id=$2`,
    [input.tenantId, input.visitorIdentityId],
  );
  const email =
    typeof identity?.contact.email === 'string' ? identity.contact.email.trim() : undefined;
  const phone =
    typeof identity?.contact.phone === 'string' ? identity.contact.phone.trim() : undefined;
  const channel: 'email' | 'sms' = email ? 'email' : 'sms';
  const recipientReference = email || phone;
  if (recipientReference === undefined) throw new Error('PASS_RECIPIENT_CONTACT_REQUIRED');
  const id = randomUUID();
  await client.query(
    `INSERT INTO notification_intents
      (id,tenant_id,template_id,template_version,locale,recipient_reference,
       recipient_classification,channel,business_resource_type,business_resource_id,
       delivery_secret_reference,status,attempts,max_attempts,idempotency_key,
       correlation_id,next_attempt_at,created_at)
     VALUES ($1,$2,'pass-delivery','pass-delivery-v1','en',$3,'confidential',$4,
             'pass',$5,$6,'pending',0,5,$7,$8,$9,$9)`,
    [
      id,
      input.tenantId,
      recipientReference,
      channel,
      input.passId,
      input.deliverySecretId,
      input.idempotencyKey,
      input.correlationId,
      input.occurredAt,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,'pass.delivery.requested',1,$3,$4,$5,$6::jsonb)`,
    [
      randomUUID(),
      input.tenantId,
      input.correlationId,
      input.idempotencyKey,
      input.occurredAt,
      JSON.stringify({
        notificationIntentId: id,
        passId: input.passId,
        channel,
      }),
    ],
  );
  return { id, status: 'pending', channel };
}

async function requiredNotificationIntent(
  client: PoolClient,
  tenantId: string,
  deliverySecretId: string,
): Promise<{ id: string; status: string; channel: 'email' | 'sms' }> {
  const row = await one<{ id: string; status: string; channel: 'email' | 'sms' }>(
    client,
    `SELECT id,status,channel FROM notification_intents
     WHERE tenant_id=$1 AND delivery_secret_reference=$2
     ORDER BY created_at DESC LIMIT 1`,
    [tenantId, deliverySecretId],
  );
  if (row === undefined) throw new Error('PASS_NOTIFICATION_INTENT_NOT_AVAILABLE');
  return row;
}

async function consumeRateLimit(
  client: PoolClient,
  clientKey: string,
  token: string,
): Promise<void> {
  const key = digest(`${clientKey}\u0000${digest(token)}`);
  const windowStartedAt = new Date(Math.floor(Date.now() / 60_000) * 60_000);
  const result = await client.query<{ request_count: number }>(
    `INSERT INTO public_pass_rate_limits
      (client_token_digest,window_started_at,request_count,expires_at)
     VALUES ($1,$2,1,$3)
     ON CONFLICT (client_token_digest,window_started_at)
     DO UPDATE SET request_count=public_pass_rate_limits.request_count+1
     RETURNING request_count`,
    [key, windowStartedAt, new Date(windowStartedAt.getTime() + 120_000)],
  );
  if ((result.rows[0]?.request_count ?? 11) > 10) {
    throw new Error('PUBLIC_PASS_RATE_LIMITED');
  }
}

async function passEvidence(
  client: PoolClient,
  input: {
    tenantId: string;
    passId: string;
    actorId: string;
    action: string;
    correlationId: string;
    beforeStatus?: string;
    afterStatus: string;
    reason?: string;
    effectiveAuthority?: string;
    occurredAt: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO pass_audit_evidence
      (tenant_id,pass_id,action,actor_id,effective_authority,reason,
       correlation_id,before_status,after_status,occurred_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      input.tenantId,
      input.passId,
      input.action,
      input.actorId,
      input.effectiveAuthority ?? 'pass.issue',
      input.reason ?? null,
      input.correlationId,
      input.beforeStatus ?? null,
      input.afterStatus,
      input.occurredAt,
    ],
  );
  await client.query(
    `INSERT INTO audit_events
     (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at,recorded_at)
     VALUES ($1::uuid,$2,$7,$1::text,'api',$3,$4,$8,$5,'success',$6,$6)`,
    [
      input.tenantId,
      input.actorId,
      input.action,
      `pass:${input.passId}`,
      input.correlationId,
      input.occurredAt,
      input.effectiveAuthority ?? 'pass.issue',
      input.reason ?? input.action,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,$3,1,$4,$5,$6,$7::jsonb)`,
    [
      randomUUID(),
      input.tenantId,
      input.action,
      input.correlationId,
      `${input.action}:${input.passId}`,
      input.occurredAt,
      JSON.stringify({ passId: input.passId }),
    ],
  );
}

async function lifecycleTransition(
  client: PoolClient,
  authority: PassAuthority,
  input: {
    pass: PassRow;
    toStatus: string;
    expectedVersion: number;
    reason: string;
    idempotencyKey: string;
    correlationId: string;
    occurredAt: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO pass_lifecycle_transitions
      (id,tenant_id,pass_id,from_status,to_status,expected_pass_version,reason,
       actor_id,authority,correlation_id,idempotency_key,occurred_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pass.manage',$9,$10,$11)`,
    [
      randomUUID(),
      authority.tenantId,
      input.pass.id,
      input.pass.status,
      input.toStatus,
      input.expectedVersion,
      input.reason.trim(),
      authority.actorId,
      input.correlationId,
      input.idempotencyKey,
      input.occurredAt,
    ],
  );
}

async function validatePassDestination(
  client: PoolClient,
  tenantId: string,
  organizationId: string,
  siteId: string,
  accessPointId?: string,
): Promise<void> {
  const result = await client.query(
    `SELECT site.id
     FROM sites site
     LEFT JOIN access_points point
       ON point.tenant_id=site.tenant_id AND point.site_id=site.id
      AND point.id=$4
     WHERE site.tenant_id=$1 AND site.organization_id=$2 AND site.id=$3
       AND site.lifecycle='active'
       AND ($4::uuid IS NULL OR (point.id IS NOT NULL AND point.lifecycle='active'))`,
    [tenantId, organizationId, siteId, accessPointId ?? null],
  );
  if (result.rowCount !== 1) throw new Error('PASS_DESTINATION_INVALID');
}

function validateChange(input: {
  expectedVersion: number;
  reason: string;
  idempotencyKey: string;
}): void {
  if (
    !Number.isSafeInteger(input.expectedVersion) ||
    input.expectedVersion < 1 ||
    input.reason.trim().length < 4 ||
    input.reason.trim().length > 500 ||
    input.idempotencyKey.length < 16 ||
    input.idempotencyKey.length > 128
  ) {
    throw new Error('PASS_CHANGE_INVALID');
  }
}

function authorizeManager(authority: PassAuthority, mutate: boolean): void {
  const allowed =
    authority.permissions.includes('*') ||
    authority.permissions.includes(mutate ? 'passes:manage' : 'passes:view') ||
    (!mutate && authority.permissions.includes('passes:manage'));
  if (!allowed) throw new Error('PASS_AUTHORITY_REQUIRED');
}

function authorizeOrganization(authority: PassAuthority, organizationId: string): void {
  if (!authority.permissions.includes('*') && !authority.organizationIds.includes(organizationId)) {
    throw new Error('PASS_ORGANIZATION_FORBIDDEN');
  }
}

function passFrom(row: PassRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    organizationId: row.organization_id,
    invitationId: row.invitation_id,
    ...(row.host_identity_id === null ? {} : { hostIdentityId: row.host_identity_id }),
    visitorIdentityId: row.visitor_identity_id,
    siteId: row.site_id,
    ...(row.access_point_id === null ? {} : { accessPointId: row.access_point_id }),
    templateVersion: row.template_version,
    validFrom: row.valid_from.toISOString(),
    validUntil: row.valid_until.toISOString(),
    directions: row.directions,
    status: row.status,
    usageLimit: row.usage_limit,
    usageCount: row.usage_count,
    ...(row.active_credential_id === null ? {} : { activeCredentialId: row.active_credential_id }),
    version: row.version,
    createdAt: row.created_at.toISOString(),
  };
}

function encryptSecret(value: unknown, key: Uint8Array) {
  const initializationVector = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, initializationVector);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return {
    ciphertext: ciphertext.toString('base64url'),
    initializationVector: initializationVector.toString('base64url'),
    authenticationTag: cipher.getAuthTag().toString('base64url'),
  };
}

function decryptSecret(row: SecretRow, key: Uint8Array, keyProfileId: string) {
  if (row.expires_at.getTime() <= Date.now()) throw new Error('DELIVERY_SECRET_EXPIRED');
  if (row.key_profile_id !== keyProfileId) {
    throw new Error('DELIVERY_SECRET_KEY_PROFILE_UNAVAILABLE');
  }
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(row.initialization_vector, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(row.authentication_tag, 'base64url'));
  return JSON.parse(
    Buffer.concat([
      decipher.update(Buffer.from(row.ciphertext, 'base64url')),
      decipher.final(),
    ]).toString('utf8'),
  ) as {
    credential: { id: string; status: string; credentialVersion: number };
    credentialPresentation: string;
    publicLinkToken: string;
  };
}

function deliverySecretKey(): Uint8Array {
  const configured = process.env.PASSOS_DELIVERY_SECRET_KEY;
  if (
    configured === undefined &&
    ['staging', 'production'].includes(process.env.PASSOS_ENVIRONMENT ?? '')
  ) {
    throw new Error('PASSOS_DELIVERY_SECRET_KEY_REQUIRED');
  }
  if (configured !== undefined) {
    const decoded = Buffer.from(configured, 'base64');
    if (decoded.length !== 32) throw new Error('PASSOS_DELIVERY_SECRET_KEY_INVALID');
    return decoded;
  }
  return createHash('sha256').update('passos-local-delivery-secret').digest();
}

function digest(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

async function one<T extends QueryResultRow>(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await queryable.query<T>(sql, [...values]);
  return result.rows[0];
}
