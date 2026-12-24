import { useState } from 'react';
import {
  Folder,
  ChevronRight,
  Download,
  Eye,
  Bookmark,
  Check,
  AlertCircle,
  BookOpen,
  FileText,
  Loader2,
} from 'lucide-react';
import {
  JAMATS,
  BOOKS,
  ENTRIES,
  type QuestionEntry,
} from '../data/catalog';
import { getMarkdownPackByJamat } from '../data/exportResources';
import { downloadMarkdownPack } from '../utils/markdownDownloader';
import { AppsPromoStrip } from './AppsPromoStrip';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';

interface FolderBrowserProps {
  selectedJamatSlug: string | null;
  selectedBookId: string | null;
  onSelectJamat: (slug: string | null) => void;
  onSelectBook: (bookId: string | null) => void;
  bookmarks: Set<string>;
  onToggleBookmark: (entryId: string) => void;
  selectedIds: Set<string>;
  onToggleSelectEntry: (entryId: string) => void;
  onToggleSelectGroup: (entries: QuestionEntry[]) => void;
  onPreviewEntry: (entryId: string, mode?: 'pdf' | 'markdown') => void;
  onSingleDownload: (entry: QuestionEntry) => void;
  downloadingEntryId: string | null;
  onOpenAppsModal: () => void;
  onOpenSubmitModal: () => void;
  onNotify: (message: string, tone?: 'info' | 'warning') => void;
}

export function FolderBrowser({
  selectedJamatSlug,
  selectedBookId,
  onSelectJamat,
  onSelectBook,
  bookmarks,
  onToggleBookmark,
  selectedIds,
  onToggleSelectEntry,
  onToggleSelectGroup,
  onPreviewEntry,
  onSingleDownload,
  downloadingEntryId,
  onOpenAppsModal,
  onOpenSubmitModal,
  onNotify,
}: FolderBrowserProps) {
  const [downloadingMd, setDownloadingMd] = useState(false);
  const activeJamat = selectedJamatSlug
    ? JAMATS.find((j) => j.slug === selectedJamatSlug) || null
    : null;

  const activeBook = selectedBookId
    ? BOOKS.find((b) => b.id === selectedBookId) || null
    : null;

  // Level 1: Jamat Folders
  if (!activeJamat) {
    return (
      <section aria-labelledby="folders-heading" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <div>
            <h1 id="folders-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
              জামাত নির্বাচন করুন
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-muted)] sm:text-sm">
              যেকোনো জামাতে ক্লিক করে কিতাব ও সালের প্রশ্ন দেখুন।
            </p>
          </div>
          <span className="hidden shrink-0 text-xs text-[var(--ink-muted)] tabular-nums sm:inline">
            {JAMATS.length}টি ফোল্ডার · {ENTRIES.length}টি প্রশ্ন
          </span>
        </div>

        <SubmitQuestionBanner onOpen={onOpenSubmitModal} className="mb-5" />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {JAMATS.map((jamat) => (
            <button
              key={jamat.slug}
              type="button"
              onClick={() => onSelectJamat(jamat.slug)}
              className="group flex min-h-[82px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left transition-all hover:border-[var(--accent)] active:scale-[0.985]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Folder className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent)]">
                    {jamat.name}
                  </h2>
                  <p
                    className="font-arabic truncate text-sm text-[var(--ink-secondary)]"
                    dir="rtl"
                    style={{ textAlign: 'left' }}
                  >
                    {jamat.arabicName}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                    {jamat.bookCount}টি কিতাব · {jamat.entryCount}টি প্রশ্ন
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </button>
          ))}
        </div>

        <AppsPromoStrip onOpen={onOpenAppsModal} className="mt-6" />
      </section>
    );
  }

  // Level 2: Books inside selected Jamat
  if (!activeBook) {
    const jamatBooks = BOOKS.filter((b) => b.jamatSlug === activeJamat.slug);
    const jamatEntries = ENTRIES.filter((e) => e.jamatSlug === activeJamat.slug);
    const mdPack = getMarkdownPackByJamat(activeJamat.slug);

    const handleDownloadJamatMd = async () => {
      if (!mdPack || downloadingMd) return;
      setDownloadingMd(true);
      const res = await downloadMarkdownPack(mdPack);
      setDownloadingMd(false);
      if (res === 'ok') {
        onNotify(`"${mdPack.downloadFileName}" ডাউনলোড শুরু হয়েছে।`, 'info');
      } else {
        onNotify('মার্কডাউন ফাইলটি পাওয়া যায়নি।', 'warning');
      }
    };

    return (
      <section aria-label={activeJamat.name} className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {/* Quiet desktop breadcrumb (mobile uses the contextual top app bar) */}
        <nav aria-label="ফোল্ডার পথ" className="mb-4 hidden items-center gap-1.5 text-xs text-[var(--ink-muted)] sm:flex">
          <button
            type="button"
            onClick={() => onSelectJamat(null)}
            className="cursor-pointer font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
          >
            হোম
          </button>
          <span aria-hidden="true">/</span>
          <span className="truncate font-semibold text-[var(--ink)]">{activeJamat.name}</span>
          <span className="ml-auto font-mono tabular-nums">
            {jamatBooks.length}টি কিতাব · {jamatEntries.length}টি প্রশ্ন
          </span>
        </nav>

        {activeJamat.note && (
          <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--ink-secondary)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bronze)]" />
            <span>{activeJamat.note}</span>
          </div>
        )}

        {mdPack && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--ink)]">
                  এই জামাতের মার্কডাউন টেক্সট (.md)
                </p>
                <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  {mdPack.recordCount}টি প্রশ্ন · {mdPack.sizeLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={downloadingMd}
              onClick={handleDownloadJamatMd}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-50"
            >
              {downloadingMd ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>ডাউনলোড</span>
            </button>
          </div>
        )}

        {jamatEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
            <BookOpen className="mb-3 h-9 w-9 text-[var(--ink-muted)]" />
            <h2 className="text-base font-semibold text-[var(--ink)]">
              এই জামাতে আলাদা প্রশ্নপত্র নেই
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--ink-muted)]">
              {activeJamat.note || 'সংশ্লিষ্ট অন্য জামাতে প্রশ্নগুলো সংরক্ষিত রয়েছে।'}
            </p>
            {activeJamat.slug === 'daura' && (
              <button
                type="button"
                onClick={() => onSelectJamat('hiea')}
                className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
              >
                <span>হাইআতুল উলয়া খুলুন</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {jamatBooks.map((book) => {
              const yearRange =
                book.years.length > 0
                  ? `${book.years[book.years.length - 1]}–${book.years[0]}`
                  : 'ফাঁকা';
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onSelectBook(book.id)}
                  className="group flex min-h-[76px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--bronze)]">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-base">
                        {book.name}
                      </h2>
                      {book.arabicName && (
                        <p
                          className="font-arabic truncate text-sm text-[var(--ink-secondary)]"
                          dir="rtl"
                          style={{ textAlign: 'left' }}
                        >
                          {book.arabicName}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                        {book.years.length}টি প্রশ্ন · {yearRange}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--accent)]" />
                </button>
              );
            })}
          </div>
        )}

        <AppsPromoStrip onOpen={onOpenAppsModal} className="mt-6" />
      </section>
    );
  }

  // Level 3: Year-wise question papers inside selected Book
  const bookEntries = ENTRIES.filter((e) => e.bookId === activeBook.id).sort(
    (a, b) => Number(b.year) - Number(a.year)
  );
  const allSelected =
    bookEntries.length > 0 && bookEntries.every((e) => selectedIds.has(e.id));

  return (
    <section aria-label={activeBook.name} className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
      {/* Quiet desktop breadcrumb (mobile uses the contextual top app bar) */}
      <nav aria-label="ফোল্ডার পথ" className="mb-4 hidden flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)] sm:flex">
        <button
          type="button"
          onClick={() => {
            onSelectBook(null);
            onSelectJamat(null);
          }}
          className="cursor-pointer font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
        >
          হোম
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => onSelectBook(null)}
          className="cursor-pointer font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
        >
          {activeJamat.name}
        </button>
        <span aria-hidden="true">/</span>
        <span className="truncate font-semibold text-[var(--ink)]">{activeBook.name}</span>
      </nav>

      {activeBook.arabicName && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <p
            className="font-arabic text-lg text-[var(--accent)]"
            dir="rtl"
            style={{ textAlign: 'left' }}
          >
            {activeBook.arabicName}
          </p>
          <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {bookEntries.length}টি প্রশ্নপত্র
          </span>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 px-4 py-2.5 text-xs text-[var(--ink-muted)] sm:px-5">
          <button
            type="button"
            onClick={() => onToggleSelectGroup(bookEntries)}
            className="inline-flex cursor-pointer items-center gap-2 font-medium hover:text-[var(--ink)]"
          >
            <span
              className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                allSelected
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)]'
              }`}
            >
              {allSelected && <Check className="h-3 w-3" />}
            </span>
            <span>সব সাল নির্বাচন করুন</span>
          </button>
          <span>প্রিভিউ ও ডাউনলোড</span>
        </div>

        <ul className="divide-y divide-[var(--border)]">
          {bookEntries.map((entry) => {
            const selected = selectedIds.has(entry.id);
            const bookmarked = bookmarks.has(entry.id);
            const busy = downloadingEntryId === entry.id;
            return (
              <li
                key={entry.id}
                className={`flex min-h-[56px] items-center justify-between gap-2 px-4 py-2.5 transition-colors sm:px-5 ${
                  selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--canvas)]/60'
                }`}
              >
                <label className="flex min-w-0 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleSelectEntry(entry.id)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                  />
                  <span className="font-mono text-base font-semibold text-[var(--ink)] tabular-nums">
                    {entry.year}
                  </span>
                </label>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(entry.id)}
                    aria-label={bookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                    className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                      bookmarked
                        ? 'text-[var(--bronze)]'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={bookmarked ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewEntry(entry.id, 'pdf')}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] sm:px-2.5"
                  >
                    <Eye className="h-4 w-4" />
                    <span className="hidden sm:inline">প্রিভিউ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewEntry(entry.id, 'markdown')}
                    aria-label={`${entry.bookName} ${entry.year} মার্কডাউন দেখুন`}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-2 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:px-2.5"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>.md</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onSingleDownload(entry)}
                    aria-label={`${entry.bookName} ${entry.year} ডাউনলোড`}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-50 sm:px-3"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{busy ? '...' : 'PDF'}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <AppsPromoStrip onOpen={onOpenAppsModal} className="mt-6" />
    </section>
  );
}
