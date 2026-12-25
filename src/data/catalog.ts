import rawCatalog from './catalogData.json';

export interface Jamat {
  slug: string;
  name: string;
  shortName: string;
  arabicName: string;
  board: string;
  order: number;
  note: string | null;
  bookCount: number;
  entryCount: number;
}

export interface Book {
  id: string;
  jamatSlug: string;
  order: number;
  folderName: string;
  name: string;
  arabicName: string;
  years: string[];
}

export interface QuestionEntry {
  id: string;
  jamatSlug: string;
  jamatName: string;
  bookId: string;
  bookFolderName: string;
  bookName: string;
  arabicName: string;
  year: string;
  fileName: string;
  relativePath: string;
}

// Jamats without any paper are listed last.
export const JAMATS: Jamat[] = [...rawCatalog.jamats].sort(
  (a, b) => Number(a.entryCount === 0) - Number(b.entryCount === 0)
);
export const BOOKS: Book[] = rawCatalog.books;
export const ENTRIES: QuestionEntry[] = rawCatalog.entries;

export const ALL_YEARS: string[] = Array.from(new Set(ENTRIES.map((e) => e.year))).sort(
  (a, b) => Number(b) - Number(a)
);

export const ACTIVE_JAMAT_COUNT = JAMATS.filter((j) => j.entryCount > 0).length;
export const TOTAL_BOOKS_WITH_ENTRIES = BOOKS.filter((b) => b.years.length > 0).length;
export const YEAR_RANGE_LABEL =
  ALL_YEARS.length > 0 ? `${ALL_YEARS[ALL_YEARS.length - 1]}–${ALL_YEARS[0]}` : '—';

export function buildEncodedFileUrl(relativePath: string): string {
  const encoded = relativePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `/${encoded}`;
}

export function toZipPath(entry: QuestionEntry, mode: 'nested' | 'flat' = 'nested'): string {
  if (mode === 'flat') {
    return `${entry.jamatName} - ${entry.fileName}`;
  }
  return `${entry.jamatName}/${entry.bookFolderName}/${entry.fileName}`;
}
