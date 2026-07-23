import type { ReconciliationViewState } from './view-model.js';

export function ReconciliationWorkspace({
  state,
}: {
  readonly state: ReconciliationViewState;
}): React.JSX.Element {
  if (state === 'empty') {
    return (
      <main>
        <h1>Reconciliation queue</h1>
        <p role="status">No open cases</p>
      </main>
    );
  }
  if (state === 'stale' || state === 'conflict') {
    return (
      <main>
        <h1>Reconciliation queue</h1>
        <p role="alert">Context changed; refresh before deciding.</p>
        <button type="button">Refresh case</button>
      </main>
    );
  }
  return (
    <main>
      <h1>Reconciliation queue</h1>
      <p>Freshness: 2 minutes</p>
      {state === 'queue' ? (
        <button type="button">Review case</button>
      ) : (
        <section>
          <h2>Immutable evidence timeline</h2>
          <ol aria-label="Immutable evidence timeline">
            <li>Exit evidence · 09:55</li>
          </ol>
          <h2>Impact preview</h2>
          <p>Occupancy +1 · confidence reconciled</p>
          <label>
            Reason
            <textarea required />
          </label>
          <button type="button">Append correction</button>
          <button type="button">Escalate case</button>
        </section>
      )}
    </main>
  );
}
