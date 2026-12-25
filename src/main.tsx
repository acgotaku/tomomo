import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from '@/App';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// The HTML can belong to another page: 404.html is served for unknown URLs,
// and nothing is prerendered during development.
if (root.dataset.path === location.pathname) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
