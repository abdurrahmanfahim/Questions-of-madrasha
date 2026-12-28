import { buildEncodedFileUrl, type QuestionEntry } from '../data/catalog';
import type { MarkdownPack } from '../data/exportResources';

const UTF8_BOM = '\uFEFF';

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

function toTxtFileName(name: string): string {
  return name.replace(/\.(pdf|md)$/i, '') + '.txt';
}

/**
 * Converts Markdown question text into clean, readable plain UTF-8 text
 * suitable for copying or saving as a `.txt` file that opens on any device.
 */
export function markdownToPlainText(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n');

  // Strip optional YAML frontmatter block
  text = text.replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, '');

  const lines = text.split('\n').map((line) => {
    const trimmed = line.trim();

    // Convert horizontal rules to a clean subtle separator
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      return '────────────────────';
    }

    // Remove Markdown headings (#, ##, ...)
    let out = line.replace(/^\s{0,3}#{1,6}\s+/, '');

    // Remove blockquote markers (> )
    out = out.replace(/^\s*>\s?/, '');

    // Clean bullet markers (- / * / +) into neat typographic bullets
    out = out.replace(/^(\s*)[-*+]\s+/, '$1• ');

    // Remove inline link syntax keeping visible text
    out = out.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // Remove inline bold / italic / code markers while keeping text intact
    out = out
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .replace(/_([^_\n]+)_/g, '$1')
      .replace(/`([^`]+)`/g, '$1');

    return out.replace(/[ \t]+$/, '');
  });

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function getEntryMarkdownUrl(entryId: string): string {
  return buildEncodedFileUrl(`markdown/entries/${entryId}.md`);
}

export function getEntryTextFileName(entry: QuestionEntry): string {
  const base = entry.fileName.replace(/\.pdf$/i, '');
  return `${base}.txt`;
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

export async function downloadEntryText(
  entry: QuestionEntry,
  preloadedText?: string | null
): Promise<'ok' | 'missing'> {
  try {
    const raw =
      preloadedText && preloadedText.trim()
        ? preloadedText
        : await fetchEntryMarkdown(entry.id);
    if (!raw) return 'missing';
    const plain = markdownToPlainText(raw);
    const blob = new Blob([UTF8_BOM + plain], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, getEntryTextFileName(entry));
    return 'ok';
  } catch {
    return 'missing';
  }
}

export async function downloadTextPack(pack: MarkdownPack): Promise<'ok' | 'missing'> {
  const url = buildEncodedFileUrl(pack.relativePath);
  try {
    const res = await fetch(url);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || contentType.includes('text/html')) {
      return 'missing';
    }
    const raw = await res.text();
    if (!raw.trim() || raw.trimStart().toLowerCase().startsWith('<!doctype html')) {
      return 'missing';
    }
    const plain = markdownToPlainText(raw);
    const blob = new Blob([UTF8_BOM + plain], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, toTxtFileName(pack.downloadFileName));
    return 'ok';
  } catch {
    return 'missing';
  }
}

export async function downloadAllTextZip(
  packs: MarkdownPack[],
  zipFileName = 'মাখযানুল-আসইলাহ-লিখিত-প্রশ্ন-সব.zip'
): Promise<{ added: number; missing: number }> {
  // Loaded on first use so it does not slow down the first screen.
  const { default: JSZip } = await import('jszip');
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
        const raw = await res.text();
        if (!raw.trim() || raw.trimStart().toLowerCase().startsWith('<!doctype html')) {
          missing += 1;
          return;
        }
        const plain = markdownToPlainText(raw);
        zip.file(toTxtFileName(pack.downloadFileName), UTF8_BOM + plain);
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
