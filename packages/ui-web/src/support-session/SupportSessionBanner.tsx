export interface SupportSessionBannerProps {
  operatorName: string;
  purpose: string;
  expiresAt: string;
  onRevoke?: () => void;
}

export function SupportSessionBanner(props: SupportSessionBannerProps) {
  return (
    <aside aria-label="Active support session" role="status">
      <strong>Support session active</strong>
      <span>
        {' '}
        {props.operatorName}: {props.purpose}. Expires {props.expiresAt}.
      </span>
      {props.onRevoke ? <button onClick={props.onRevoke}>Revoke support access</button> : null}
    </aside>
  );
}
