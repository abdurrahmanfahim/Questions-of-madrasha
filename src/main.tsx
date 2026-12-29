import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { reloadWhenSafe } from './utils/reloadGuard';
import './index.css';

const UPDATE_CHECK_INTERVAL_MS = 15 * 60 * 1000;
const PRELOAD_RELOAD_KEY = 'makhzanul-preload-reloaded';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let isRefreshing = false;

  // Reload once when a newer service worker takes control over an existing session
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || isRefreshing) return;
    isRefreshing = true;
    reloadWhenSafe(() => window.location.reload());
  });

  // Recover smoothly if an open tab requests a chunk from a superseded deployment
  window.addEventListener('vite:preloadError', (event) => {
    try {
      if (sessionStorage.getItem(PRELOAD_RELOAD_KEY) === '1') return;
      sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1');
    } catch {
      return;
    }
    event.preventDefault();
    window.location.reload();
  });

  try {
    sessionStorage.removeItem(PRELOAD_RELOAD_KEY);
  } catch {
    // ignore storage errors
  }

  registerSW({
    immediate: true,
    onRegisteredSW(swUrl, registration) {
      if (!registration) return;

      const checkForUpdate = () => {
        if (!navigator.onLine) return;
        fetch(swUrl, {
          cache: 'no-store',
          headers: { 'cache-control': 'no-cache' },
        })
          .then((res) => {
            if (res.ok) {
              return registration.update();
            }
            return undefined;
          })
          .catch(() => {
            // ignore transient network failures while offline
          });
      };

      // Poll periodically while the app stays open
      window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);

      // Re-check whenever user returns to the app or regains internet connectivity
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate();
        }
      });
      window.addEventListener('online', checkForUpdate);
    },
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
