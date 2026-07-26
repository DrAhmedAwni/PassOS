import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { AdminApp } from './AdminApp.js';
import './styles.css';

const root = document.querySelector<HTMLElement>('#root');
if (!root) throw new Error('Root element is missing');
createRoot(root).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
);
