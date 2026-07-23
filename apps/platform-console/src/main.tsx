import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

function App(): React.JSX.Element {
  return (
    <main>
      <h1>PassOS Platform Console</h1>
      <p>Engineering foundation ready.</p>
    </main>
  );
}

const root = document.querySelector<HTMLElement>('#root');
if (!root) throw new Error('Root element is missing');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
