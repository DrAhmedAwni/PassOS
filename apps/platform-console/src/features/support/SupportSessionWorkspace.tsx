export interface VisibleSupportSession {
  id: string;
  tenantName: string;
  operatorName: string;
  purpose: string;
  scope: readonly string[];
  allowedActions: readonly string[];
  expiresAt: string;
}

export function SupportSessionWorkspace({
  session,
  now,
}: {
  session?: VisibleSupportSession;
  now: string;
}) {
  if (!session) return <p role="status">No active support session</p>;
  const remainingSeconds = Math.max(
    0,
    Math.floor((Date.parse(session.expiresAt) - Date.parse(now)) / 1000),
  );
  return (
    <section aria-labelledby="support-session-title">
      <h2 id="support-session-title">Visible support session</h2>
      <p role="status">
        {session.operatorName} supporting {session.tenantName}: {session.purpose}
      </p>
      <p>Expires in {remainingSeconds} seconds</p>
      <h3>Allowed actions</h3>
      <ul>
        {session.allowedActions.map((action) => (
          <li key={action}>{action}</li>
        ))}
      </ul>
      <button type="button">Request extension</button>
      <button type="button">Revoke now</button>
      <button type="button">End session</button>
    </section>
  );
}
