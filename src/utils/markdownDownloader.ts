import JSZip from 'jszip';
import { buildEncodedFileUrl, type QuestionEntry } from '../data/catalog';
import type { MarkdownPack } from '../data/exportResources';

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

export function getEntryMarkdownUrl(entryId: string): string {
  return buildEncodedFileUrl(`markdown/entries/${entryId}.md`);
}

export function getEntryMarkdownFileName(entry: QuestionEntry): string {
  const base = entry.fileName.replace(/\.pdf$/i, '');
  return `${base}.md`;
}

export async function fetchEntryMarkdown(
  entryId: string,
  signal?: AbortSignal
): Promise<string | null> {
  const url = getEntryMarkdownUrl(entryId);
  const res = await fetch(url, { signal });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || contentType.includes('text/html')) {
    return null;
  }
  const text = await res.text();
  if (!text.trim() || text.trimStart().toLowerCase().startsWith('<!doctype html')) {
    return null;
  }
  return text;
}

export async function downloadEntryMarkdown(
  entry: QuestionEntry,
  preloadedText?: string | null
): Promise<'ok' | 'missing'> {
  try {
    const text = preloadedText && preloadedText.trim()
      ? preloadedText
      : await fetchEntryMarkdown(entry.id);
    if (!text) return 'missing';
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, getEntryMarkdownFileName(entry));
    return 'ok';
  } catch {
    return 'missing';
  }
}

export async function downloadMarkdownPack(pack: MarkdownPack): Promise<'ok' | 'missing'> {
  const url = buildEncodedFileUrl(pack.relativePath);
  try {
    const res = await fetch(url);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || contentType.includes('text/html')) {
      return 'missing';
    }
    const text = await res.text();
    if (!text.trim() || text.trimStart().toLowerCase().startsWith('<!doctype html')) {
      return 'missing';
    }
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, pack.downloadFileName);
    return 'ok';
  } catch {
    return 'missing';
  }
}

export async function downloadAllMarkdownZip(
  packs: MarkdownPack[],
  zipFileName = 'মাখযানুল-আসইলাহ-মার্কডাউন-সব.zip'
): Promise<{ added: number; missing: number }> {
  const zip = new JSZip();
  let added = 0;
  let missing = 0;

  await Promise.all(
    packs.map(async (pack) => {
      try {
        const res = await fetch(buildEncodedFileUrl(pack.relativePath));
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html')) {
          missing += 1;
          return;
        }
        const text = await res.text();
        if (!text.trim() || text.trimStart().toLowerCase().startsWith('<!doctype html')) {
          missing += 1;
          return;
        }
        zip.file(pack.downloadFileName, text);
        added += 1;
      } catch {
        missing += 1;
      }
    })
  );

  if (added === 0) {
    return { added: 0, missing };
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  triggerBlobDownload(blob, zipFileName);
  return { added, missing };
}
