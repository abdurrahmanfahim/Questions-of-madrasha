/** Explicit "keep for offline" saving. */
import { buildEncodedFileUrl, type QuestionEntry } from '../data/catalog';
import { getEntryMarkdownUrl } from './markdownDownloader';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Same cache names as the service worker's runtimeCaching rules in vite.config.ts.
const PDF_CACHE = 'paper-pdf';
const TEXT_CACHE = 'paper-text';

export const offlineSupported =
  typeof window !== 'undefined' && 'caches' in window && 'serviceWorker' in navigator;

const pdfUrl = (entry: QuestionEntry) => buildEncodedFileUrl(entry.relativePath);

export async function countSaved(entries: QuestionEntry[]): Promise<number> {
  const cache = await caches.open(PDF_CACHE);
  const hits = await Promise.all(
    entries.map((entry) => cache.match(pdfUrl(entry), { ignoreVary: true }))
  );
  return hits.filter(Boolean).length;
}

/** False when there is no such file: the server answers with the app's HTML page. */
async function store(cacheName: string, url: string): Promise<boolean> {
  const res = await fetch(url);
  if (!res.ok || res.headers.get('content-type')?.includes('text/html')) return false;
  await (await caches.open(cacheName)).put(url, res);
  return true;
}

/** Saves PDFs and written versions; returns how many papers could not be saved. */
export async function saveForOffline(
  entries: QuestionEntry[],
  onProgress: (done: number) => void
): Promise<number> {
  // Ask the browser not to evict these when storage runs low.
  navigator.storage?.persist?.().catch(() => {});
  // অফলাইনে PDF দেখতে ইঞ্জিনটাও লাগবে
  await store('pdf-engine', pdfWorkerUrl).catch(() => false);
  let next = 0;
  let done = 0;
  let failed = 0;
  async function worker() {
    while (next < entries.length) {
      const entry = entries[next++];
      try {
        if (!(await store(PDF_CACHE, pdfUrl(entry)))) failed++;
        await store(TEXT_CACHE, getEntryMarkdownUrl(entry.id));
      } catch {
        failed++;
      }
      onProgress(++done);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return failed;
}
