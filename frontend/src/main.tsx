import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RootRouter } from './site/SiteApp';
import '@fontsource-variable/manrope';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './index.css';
import './workspace.css';
import './site/site.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
  <RootRouter />
  </StrictMode>
);
