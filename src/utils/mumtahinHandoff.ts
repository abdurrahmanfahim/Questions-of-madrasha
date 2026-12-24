import mumtahinJsonMap from '../data/mumtahinJsonMap.json';
import { buildEncodedFileUrl } from '../data/catalog';

export const MUMTAHIN_URL = 'https://mumtahin.pages.dev';
export const MUMTAHIN_IMPORT_BASE_URL = `${MUMTAHIN_URL}/import/paper`;
export const MUMTAHIN_LOGO_PATH = '/assets/aistudio/android-chrome-192x192_a8c08193.png';

/**
 * Feature flag: stays false until /import/paper is deployed on mumtahin.pages.dev.
 * Set VITE_ENABLE_MUMTAHIN_HANDOFF=true in Cloudflare Pages / .env to enable buttons.
 */
export const ENABLE_MUMTAHIN_HANDOFF =
  import.meta.env.VITE_ENABLE_MUMTAHIN_HANDOFF === 'true';

const MAX_ENCODED_DATA_LENGTH = 60000;

interface RawMumtahinJsonFile {
  papers?: Array<{
    title?: unknown;
    blocks?: unknown;
    folderPath?: unknown;
  }>;
}

const jsonPathById: Record<string, string> = mumtahinJsonMap;
const paperCache = new Map<string, { title: string; blocks: unknown[] }>();

export function hasMumtahinJson(entryId: string): boolean {
  return Boolean(jsonPathById[entryId]);
}

export function canOpenInMumtahin(entryId: string): boolean {
  return ENABLE_MUMTAHIN_HANDOFF && hasMumtahinJson(entryId);
}

export function getMumtahinJsonPath(entryId: string): string | null {
  const rel = jsonPathById[entryId];
  return rel ? buildEncodedFileUrl(rel) : null;
}

const toB64Url = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function encode(obj: unknown): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== 'function') return `j.${toB64Url(json)}`;
  const copy = new Uint8Array(json.byteLength);
  copy.set(json);
  const stream = new Blob([copy])
    .stream()
    .pipeThrough(new CompressionStream('deflate'));
  return `z.${toB64Url(new Uint8Array(await new Response(stream).arrayBuffer()))}`;
}

// একই পেপারের id সবসময় একই ("mk-" + প্রথম ১৬ বাইটের SHA-256 হেক্স), তাই দুবার পাঠালেও চেনা যায়
export async function stableId(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const hash = await crypto.subtle.digest('SHA-256', copy);
  return (
    'mk-' +
    [...new Uint8Array(hash)]
      .slice(0, 16)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}

function normalizeFetchUrl(jsonPath: string): string {
  // Preserve already-encoded paths returned by getMumtahinJsonPath while supporting raw paths too
  try {
    if (decodeURI(jsonPath) !== jsonPath) return jsonPath;
  } catch {
    return jsonPath;
  }
  return encodeURI(jsonPath);
}

export async function buildPaperUrl(jsonPath: string): Promise<string> {
  const fetchUrl = normalizeFetchUrl(jsonPath);
  let paper = paperCache.get(fetchUrl);

  if (!paper) {
    const res = await fetch(fetchUrl);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || contentType.includes('text/html')) {
      throw new Error('প্রশ্নপত্রের ফাইল পাওয়া যায়নি');
    }

    const rawText = await res.text();
    if (!rawText.trim() || rawText.trimStart().toLowerCase().startsWith('<!doctype html')) {
      throw new Error('প্রশ্নপত্রের ফাইল পাওয়া যায়নি');
    }

    const parsed = JSON.parse(rawText) as RawMumtahinJsonFile;
    const firstPaper = parsed?.papers?.[0];
    if (!firstPaper || !Array.isArray(firstPaper.blocks)) {
      throw new Error('প্রশ্নপত্রের ফাইল পাওয়া যায়নি');
    }

    // Strictly exclude folderPath; send only title and blocks
    paper = {
      title: typeof firstPaper.title === 'string' ? firstPaper.title : '',
      blocks: firstPaper.blocks,
    };
    paperCache.set(fetchUrl, paper);
  }

  const id = await stableId(JSON.stringify(paper));
  const data = await encode({ v: 1, id, paper });
  if (data.length > MAX_ENCODED_DATA_LENGTH) {
    throw new Error('প্রশ্নপত্রটি লিংকে পাঠানোর জন্য বড়');
  }
  return `${MUMTAHIN_URL}/import/paper#d=${data}`;
}

export async function openInMumtahin(jsonPath: string): Promise<string> {
  if (!ENABLE_MUMTAHIN_HANDOFF) {
    throw new Error('মুমতাহিনে /import/paper রুটটি এখনো চালু হয়নি।');
  }

  const tab = window.open('about:blank', '_blank'); // ক্লিকের সাথে সাথেই
  if (!tab) throw new Error('পপ-আপ চালু করুন');
  tab.opener = null;
  try {
    const url = await buildPaperUrl(jsonPath);
    tab.location.href = url;
    return url;
  } catch (err) {
    tab.close();
    throw err;
  }
}
