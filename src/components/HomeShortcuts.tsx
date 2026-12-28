import { Bookmark, Clock } from 'lucide-react';
import { ENTRIES, type QuestionEntry } from '../data/catalog';
import { entryPath, linkClick } from '../utils/routes';
import { toBn } from '../utils/bn';

interface HomeShortcutsProps {
  lastViewedId: string | null;
  bookmarks: Set<string>;
  onPreviewEntry: (entryId: string) => void;
  onShowBookmarks: () => void;
}

const MAX_BOOKMARK_CARDS = 8;

/** One sideways row, so the jamat list stays near the top of the screen. */
export function HomeShortcuts({
  lastViewedId,
  bookmarks,
  onPreviewEntry,
  onShowBookmarks,
}: HomeShortcutsProps) {
  const last = ENTRIES.find((e) => e.id === lastViewedId);
  const marked = ENTRIES.filter((e) => bookmarks.has(e.id) && e.id !== last?.id);
  if (!last && marked.length === 0) return null;

  const card = (entry: QuestionEntry, isLast: boolean) => (
    <li key={entry.id} className="shrink-0">
      <a
        href={entryPath(entry.id)}
        onClick={linkClick(() => onPreviewEntry(entry.id))}
        className="flex min-h-[58px] w-44 flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 hover:border-[var(--accent)]"
      >
        <span className="flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
          {isLast ? (
            <Clock className="h-3 w-3" />
          ) : (
            <Bookmark className="h-3 w-3 text-[var(--bronze)]" fill="currentColor" />
          )}
          {isLast ? 'সর্বশেষ দেখা' : 'বুকমার্ক'}
        </span>
        <span className="truncate text-sm font-semibold text-[var(--ink)]">
          {entry.bookName} — {toBn(entry.year)}
        </span>
        <span className="truncate text-[11px] text-[var(--ink-muted)]">{entry.jamatName}</span>
      </a>
    </li>
  );

  return (
    <section aria-label="আপনার প্রশ্ন" className="mb-3">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {last && card(last, true)}
        {marked.slice(0, MAX_BOOKMARK_CARDS).map((e) => card(e, false))}
        {bookmarks.size > 0 && (
          <li className="flex shrink-0">
            <button
              type="button"
              onClick={onShowBookmarks}
              className="cursor-pointer whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              সব বুকমার্ক ({toBn(bookmarks.size)})
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}
