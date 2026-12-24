import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

const UPDATE_CHECK_INTERVAL_MS = 15 * 60 * 1000;
const PRELOAD_RELOAD_KEY = 'makhzanul-preload-reloaded';

// Prevent browser-level pinch zoom on the app shell (including iOS Safari, which ignores user-scalable=no).
// Question papers inside PdfPreviewModal implement their own smooth pinch-to-zoom handler.
if (typeof document !== 'undefined') {
  const preventGestureZoom = (event: Event) => {
    event.preventDefault();
  };
  document.addEventListener('gesturestart', preventGestureZoom, { passive: false });
  document.addEventListener('gesturechange', preventGestureZoom, { passive: false });
  document.addEventListener('gestureend', preventGestureZoom, { passive: false });
  document.addEventListener(
    'touchmove',
    (event) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    },
    { passive: false }
  );
  // Prevent Ctrl/Cmd + wheel browser zoom on desktop UI outside the PDF preview
  document.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
      }
    },
    { passive: false }
  );
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let isRefreshing = false;

  // Reload once when a newer service worker takes control over an existing session
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || isRefreshing) return;
    isRefreshing = true;
    window.location.reload();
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
    <App />
  </React.StrictMode>
);
