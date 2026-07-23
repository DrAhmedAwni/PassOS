import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { InvitationWizard } from './features/invitations/InvitationWizard.js';
import { PublicPass } from './features/public-pass/PublicPass.js';

function App(): React.JSX.Element {
  if (window.location.pathname.startsWith('/public/pass-links/')) {
    return (
      <PublicPass
        language={navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en'}
        initialState={window.location.hash.includes('credential=') ? 'active' : 'invalid'}
      />
    );
  }
  return <InvitationWizard language="en" />;
}

const root = document.querySelector<HTMLElement>('#root');
if (!root) throw new Error('Root element is missing');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
