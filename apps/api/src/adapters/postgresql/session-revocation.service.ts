import type { SessionRevocationPort } from '@passos/application';
import type { Pool } from 'pg';

export class PostgresSessionRevocation implements SessionRevocationPort {
  constructor(private readonly pool: Pool) {}

  async isRevoked(sessionId: string): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT 1 FROM revoked_oidc_sessions
       WHERE session_id=$1 AND (expires_at IS NULL OR expires_at>now())`,
      [sessionId],
    );
    return result.rowCount === 1;
  }

  async revoke(input: {
    sessionId: string;
    revokedBy: string;
    reason: string;
    expiresAt?: string;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO revoked_oidc_sessions
        (session_id,revoked_at,expires_at,revoked_by,reason)
       VALUES ($1,now(),$2,$3,$4)
       ON CONFLICT (session_id) DO UPDATE
       SET revoked_at=excluded.revoked_at,expires_at=excluded.expires_at,
           revoked_by=excluded.revoked_by,reason=excluded.reason`,
      [input.sessionId, input.expiresAt ?? null, input.revokedBy, input.reason],
    );
  }
}
