import { buildEncodedFileUrl, toZipPath, type QuestionEntry } from '../data/catalog';

export interface ZipProgressState {
  phase: 'fetching' | 'compressing' | 'done' | 'cancelled' | 'error';
  title: string;
  total: number;
  processed: number;
  added: number;
  missing: string[];
  currentName: string;
  percent: number;
  errorMessage?: string;
}

export interface ZipBuildResult {
  added: number;
  missing: string[];
  cancelled: boolean;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadEntriesAsZip(
  entries: QuestionEntry[],
  zipFileName: string,
  title: string,
  onProgress: (state: ZipProgressState) => void,
  signal: AbortSignal
): Promise<ZipBuildResult> {
  // Loaded on first use so it does not slow down the first screen.
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const missing: string[] = [];
  let added = 0;
  let processed = 0;
  const total = entries.length;

  onProgress({
    phase: 'fetching',
    title,
    total,
    processed: 0,
    added: 0,
    missing: [],
    currentName: 'প্রস্তুত হচ্ছে...',
    percent: 0,
  });

  const concurrency = 4;
  let cursor = 0;

  async function worker() {
    while (cursor < entries.length) {
      if (signal.aborted) return;
      const idx = cursor++;
      const entry = entries[idx];

      onProgress({
        phase: 'fetching',
        title,
        total,
        processed,
        added,
        missing: [...missing],
        currentName: `${entry.bookName} (${entry.year})`,
        percent: total > 0 ? Math.round((processed / total) * 85) : 0,
      });

      try {
        const res = await fetch(buildEncodedFileUrl(entry.relativePath), { signal });
        const contentType = res.headers.get('content-type') || '';
        // Cloudflare Pages SPA fallback returns index.html with 200 when a static file is missing
        if (!res.ok || contentType.includes('text/html')) {
          missing.push(`${entry.jamatName} / ${entry.bookName} (${entry.year})`);
        } else {
          const blob = await res.blob();
          if (blob.size === 0) {
            missing.push(`${entry.jamatName} / ${entry.bookName} (${entry.year})`);
          } else {
            zip.file(toZipPath(entry, 'nested'), blob);
            added += 1;
          }
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        missing.push(`${entry.jamatName} / ${entry.bookName} (${entry.year})`);
      }

      processed += 1;
      onProgress({
        phase: 'fetching',
        title,
        total,
        processed,
        added,
        missing: [...missing],
        currentName: `${entry.bookName} (${entry.year})`,
        percent: total > 0 ? Math.round((processed / total) * 85) : 0,
      });
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
  await Promise.all(workers);

  if (signal.aborted) {
    onProgress({
      phase: 'cancelled',
      title,
      total,
      processed,
      added,
      missing,
      currentName: 'বাতিল করা হয়েছে',
      percent: 0,
    });
    return { added, missing, cancelled: true };
  }

  if (added === 0) {
    onProgress({
      phase: 'done',
      title,
      total,
      processed,
      added: 0,
      missing,
      currentName: 'কোনো PDF ফাইল এখনো যুক্ত করা হয়নি।',
      percent: 100,
    });
    return { added: 0, missing, cancelled: false };
  }

  onProgress({
    phase: 'compressing',
    title,
    total,
    processed,
    added,
    missing,
    currentName: 'ZIP ফাইল তৈরি হচ্ছে...',
    percent: 88,
  });

  const zipBlob = await zip.generateAsync(
    { type: 'blob', compression: 'STORE' },
    (meta) => {
      onProgress({
        phase: 'compressing',
        title,
        total,
        processed,
        added,
        missing,
        currentName: 'ZIP ফাইল তৈরি হচ্ছে...',
        percent: Math.min(99, 86 + Math.round((meta.percent / 100) * 14)),
      });
    }
  );

  triggerBlobDownload(zipBlob, zipFileName.endsWith('.zip') ? zipFileName : `${zipFileName}.zip`);

  onProgress({
    phase: 'done',
    title,
    total,
    processed,
    added,
    missing,
    currentName: 'ডাউনলোড শুরু হয়েছে!',
    percent: 100,
  });

  return { added, missing, cancelled: false };
}

export async function downloadSinglePdf(entry: QuestionEntry): Promise<'ok' | 'missing'> {
  const url = buildEncodedFileUrl(entry.relativePath);
  try {
    const res = await fetch(url);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || contentType.includes('text/html')) {
      return 'missing';
    }
    const blob = await res.blob();
    if (blob.size === 0) return 'missing';
    triggerBlobDownload(blob, entry.fileName);
    return 'ok';
  } catch {
    return 'missing';
  }
}
