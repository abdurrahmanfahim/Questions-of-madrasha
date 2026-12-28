/** Maps what is on screen to a shareable URL and back: /{jamat}/{book}/{year} */
import { BOOKS, ENTRIES, JAMATS } from '../data/catalog';
import type { AppTab } from '../components/BottomNav';
import { toBn } from './bn';

export interface Route {
  tab: AppTab;
  jamat: string | null;
  book: string | null;
  previewEntryId: string | null;
  submitOpen?: boolean;
}

const SITE_NAME = 'মাখযানুল আসইলাহ';
const HOME_TITLE = 'মাখযানুল আসইলাহ (مخزن الأسئلة) - Befaq Question Bank';
const TAB_TITLES: Record<string, string> = {
  all: 'সব প্রশ্ন',
  bank: 'প্রশ্ন বানান',
  downloads: 'ডাউনলোড',
  about: 'পরিচিতি',
};
const HOME: Route = { tab: 'home', jamat: null, book: null, previewEntryId: null };

export const jamatPath = (slug: string) => `/${slug}`;

export function bookPath(bookId: string): string {
  const book = BOOKS.find((b) => b.id === bookId);
  return book ? `/${book.jamatSlug}/${book.id.slice(book.jamatSlug.length + 1)}` : '/';
}

export function entryPath(entryId: string): string {
  const entry = ENTRIES.find((e) => e.id === entryId);
  return entry ? `${bookPath(entry.bookId)}/${entry.year}` : '/';
}

export function routeToPath(route: Route): string {
  if (route.submitOpen) return '/submit';
  if (route.previewEntryId) return entryPath(route.previewEntryId);
  if (route.tab !== 'home') return `/${route.tab}`;
  if (route.book) return bookPath(route.book);
  return route.jamat ? jamatPath(route.jamat) : '/';
}

/** Unknown paths fall back to the nearest valid parent. */
export function parsePath(pathname: string): Route {
  const [first, second, third] = pathname.split('/').filter(Boolean);
  if (!first) return HOME;
  if (first === 'submit' && !second) return { ...HOME, submitOpen: true };
  if (!second && Object.prototype.hasOwnProperty.call(TAB_TITLES, first)) return { ...HOME, tab: first as AppTab };
  const jamat = JAMATS.find((j) => j.slug === first);
  if (!jamat) return HOME;
  const route: Route = { ...HOME, jamat: jamat.slug };
  const book = BOOKS.find((b) => b.id === `${jamat.slug}-${second}`);
  if (!book) return route;
  const entry = ENTRIES.find((e) => e.bookId === book.id && e.year === third);
  return { ...route, book: book.id, previewEntryId: entry?.id ?? null };
}

export function routeTitle(route: Route): string {
  if (route.submitOpen) return `পুরোনো প্রশ্নপত্র জমা দিন — ${SITE_NAME}`;
  const entry = ENTRIES.find((e) => e.id === route.previewEntryId);
  if (entry) return `${entry.bookName} ${toBn(entry.year)} (${entry.jamatName}) — ${SITE_NAME}`;
  if (route.tab !== 'home') return `${TAB_TITLES[route.tab]} — ${SITE_NAME}`;
  const jamat = JAMATS.find((j) => j.slug === route.jamat);
  const book = BOOKS.find((b) => b.id === route.book);
  if (book && jamat) return `${book.name} (${jamat.name}) — ${SITE_NAME}`;
  return jamat ? `${jamat.name} — ${SITE_NAME}` : HOME_TITLE;
}

export function allPaths(): string[] {
  return [
    '/',
    '/all',
    '/about',
    '/submit',
    ...JAMATS.map((j) => jamatPath(j.slug)),
    ...BOOKS.filter((b) => b.years.length > 0).map((b) => bookPath(b.id)),
    ...ENTRIES.map((e) => entryPath(e.id)),
  ];
}

/** Keeps real <a href> links while navigating in-app; modified clicks still open a new tab. */
export function linkClick(action: () => void) {
  return (e: {
    button: number;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    preventDefault: () => void;
  }) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    action();
  };
}
