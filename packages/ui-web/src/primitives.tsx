import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface StatusMessageProps {
  readonly icon: ReactNode;
  readonly label: string;
  readonly detail?: string;
  readonly role?: 'status' | 'alert';
}

export function StatusMessage({ icon, label, detail, role = 'status' }: StatusMessageProps) {
  return (
    <section role={role} aria-label={label}>
      <span aria-hidden="true">{icon}</span>
      <strong>{label}</strong>
      {detail === undefined ? null : <p>{detail}</p>}
    </section>
  );
}

export function PrimaryButton({
  children,
  ...properties
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...properties}>
      {children}
    </button>
  );
}
