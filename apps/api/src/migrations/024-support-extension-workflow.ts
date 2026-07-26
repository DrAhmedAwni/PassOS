export const supportExtensionWorkflowMigration = {
  id: '024-support-extension-workflow',
  sql: `
    ALTER TABLE support_sessions
      ADD COLUMN IF NOT EXISTS extends_session_id uuid REFERENCES support_sessions(id);

    CREATE INDEX IF NOT EXISTS support_sessions_extension
      ON support_sessions(extends_session_id)
      WHERE extends_session_id IS NOT NULL;
  `,
} as const;
