import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { OrganizationSetup } from './features/organization-setup/OrganizationSetup.js';

function App(): React.JSX.Element {
  return <OrganizationSetup language="en" />;
}

const root = document.querySelector<HTMLElement>('#root');
if (!root) throw new Error('Root element is missing');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
