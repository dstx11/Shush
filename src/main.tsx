import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { profileMetadata, rosterPath } from './data/meta';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { preloadRoute } from './lib/routes';
import './styles/base.css';
import './styles/fonts.css';
import './styles/system.css';
import './styles/editorial.css';
import './styles/footer.css';

// Social crawlers receive the full profile. The interactive roster retains its
// established query-string navigation, including history, filters and fragments.
const initialUrl = new URL(window.location.href);
const profile = profileMetadata[initialUrl.pathname.replace(/\/$/, '')];
if (profile) {
  initialUrl.pathname = rosterPath;
  initialUrl.searchParams.set('player', profile.player);
  history.replaceState(history.state, '', initialUrl);
}
const initialPath = window.location.pathname;
preloadRoute(initialPath).then((initialModule) => {
  // The keyboard visitor may already be navigating the static page.
  const teamFocused = document.activeElement?.matches('.team-link');
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <App initialPage={initialModule?.default} initialPath={initialPath} teamFocused={teamFocused} />
        </BrowserRouter>
      </ErrorBoundary>
    </React.StrictMode>,
  );
}).catch(() => {
  // A failed module load must never leave a static prerender behind an overlay.
  document.getElementById('shush-boot-stage')?.remove();
});

import "./styles/v5.css";

import './styles/experience.css';
import './styles/seasonal.css';
import './styles/motion-v3.css';

import './styles/navigation-assets.css';
import './styles/brand-assets.css';
