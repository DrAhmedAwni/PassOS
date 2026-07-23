type PassManagementState =
  'preview' | 'confirm-revoke' | 'reapproval' | 'delivery-failed' | 'success' | 'conflict';

export function PassChangeWorkspace({
  state,
}: {
  readonly state: PassManagementState;
}): React.JSX.Element {
  return (
    <main data-state={state}>
      <h1>Manage pass</h1>
      <p role={state === 'conflict' ? 'alert' : 'status'}>
        {state === 'preview'
          ? 'Impact preview: old QR will stop and a new QR will be delivered.'
          : state === 'confirm-revoke'
            ? 'This immediately ends future access and cannot be undone.'
            : state === 'reapproval'
              ? 'This change expands access and requires approval.'
              : state === 'delivery-failed'
                ? 'Access changed safely, but delivery failed.'
                : state === 'success'
                  ? 'Pass change completed.'
                  : 'The pass changed since preview. Refresh before continuing.'}
      </p>
      {(state === 'preview' || state === 'confirm-revoke') && (
        <label>
          Reason
          <textarea required minLength={8} />
        </label>
      )}
      <button type="button">
        {state === 'confirm-revoke'
          ? 'Confirm revoke pass'
          : state === 'delivery-failed'
            ? 'Retry delivery'
            : state === 'conflict'
              ? 'Refresh pass'
              : 'Continue'}
      </button>
    </main>
  );
}
