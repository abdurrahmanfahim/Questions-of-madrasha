import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { allPaths } from './src/utils/routes';

const SITE_URL = 'https://makhzanulasilah.pages.dev';

// A missing file comes back as the app's HTML with status 200; never cache that as a paper.
const onlyRealFiles = {
  cacheWillUpdate: async ({ response }: { response: Response }) =>
    response.status === 200 && !response.headers.get('content-type')?.includes('text/html')
      ? response
      : null,
};

// Chat apps read Open Graph tags without running the app, so /submit gets its own HTML file.
function submitPage(): Plugin {
  const title = 'পুরোনো প্রশ্নপত্র আছে? জমা দিন';
  const description =
    'বেফাক ও হাইআতুল উলয়ার পুরোনো প্রশ্নপত্রের ছবি বা PDF জমা দিন। ছাত্র-শিক্ষক সবাই উপকৃত হবেন।';
  return {
    name: 'makhzan-submit-page',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset') return;
      const html = String(index.source)
        .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        .replace(/(property="og:title"\s+content=")[^"]*/, `$1${title}`)
        .replace(/(property="og:description"\s+content=")[^"]*/, `$1${description}`)
        .replace(/(name="description"\s+content=")[^"]*/, `$1${description}`)
        .replace(/(property="og:url"\s+content=")[^"]*/, `$1${SITE_URL}/submit`);
      this.emitFile({ type: 'asset', fileName: 'submit.html', source: html });
    },
  };
}

function sitemap(): Plugin {
  return {
    name: 'makhzan-sitemap',
    apply: 'build',
    generateBundle() {
      const urls = allPaths()
        .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
        .join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    sitemap(),
    submitPage(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        id: '/',
        name: 'মাখযানুল আসইলাহ প্রশ্নভান্ডার',
        short_name: 'মাখযানুল',
        description:
          'বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ ও আল-হাইআতুল উলয়ার সকল জামাতের বিগত বছরের প্রশ্নপত্র সংকলন।',
        theme_color: '#0f5634',
        background_color: '#f7f4ee',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'bn',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,woff,woff2}'],
        globIgnores: ['**/pdf.worker*', '**/submit.html', '**/মখযানুল আসইলাহ প্রশ্নভান্ডার/**', '**/markdown/**', '**/mumtahin_json/**'],
        navigateFallbackDenylist: [/\.pdf$/i, /\.md$/i, /\.json$/i, /\.(xml|txt)$/i, /মখযানুল/, /^\/markdown\//, /^\/mumtahin_json\//],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          // The PDF engine is large, so it is fetched only when first needed.
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/pdf.worker'),
            handler: 'CacheFirst',
            options: { cacheName: 'pdf-engine', expiration: { maxEntries: 2 } },
          },
          // Every paper that was opened or saved stays readable without a network.
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.endsWith('.pdf'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'paper-pdf',
              matchOptions: { ignoreVary: true },
              plugins: [onlyRealFiles],
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && url.pathname.startsWith('/markdown/'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'paper-text',
              matchOptions: { ignoreVary: true },
              plugins: [onlyRealFiles],
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-cache-v2',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache-v2',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
