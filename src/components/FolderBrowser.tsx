import { blockInAppDownload } from '../utils/inApp';
import { toBn } from '../utils/bn';
import { bookPath, entryPath, jamatPath, linkClick } from '../utils/routes';
import { Fragment, useState } from 'react';
import {
  ChevronRight,
  Download,
  Bookmark,
  Check,
  AlertCircle,
  BookOpen,
  FileText,
  FilePlus2,
  Loader2,
  UploadCloud,
} from 'lucide-react';
import {
  JAMATS,
  BOOKS,
  ENTRIES,
  type QuestionEntry,
} from '../data/catalog';
import {
  ENABLE_MUMTAHIN_QUESTION_BANK,
  getBankBook,
} from '../utils/mumtahinQuestionBank';
import type { PromotedApp } from '../data/siteConfig';
import { getMarkdownPackByJamat } from '../data/exportResources';
import { downloadTextPack } from '../utils/markdownDownloader';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';
import { OfflineSaveRow } from './OfflineSaveRow';
import { HomeShortcuts } from './HomeShortcuts';
import {
  AppBannerCarousel,
  chunkItems,
  shouldShowBannerAfterChunk,
} from './AppBannerCarousel';

interface FolderBrowserProps {
  selectedJamatSlug: string | null;
  selectedBookId: string | null;
  onSelectJamat: (slug: string | null) => void;
  onSelectBook: (bookId: string | null) => void;
  bookmarks: Set<string>;
  selectedIds: Set<string>;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  onToggleSelectEntry: (entryId: string) => void;
  onToggleSelectGroup: (entries: QuestionEntry[]) => void;
  onPreviewEntry: (entryId: string, mode?: 'pdf' | 'markdown') => void;
  onOpenSubmitModal: (bookId?: string) => void;
  onOpenAppBanner: (appId: PromotedApp['id']) => void;
  onNotify: (message: string, tone?: 'info' | 'warning') => void;
  onOpenQuestionBank: () => void;
  lastViewedId: string | null;
  onShowBookmarks: () => void;
}

export function FolderBrowser({
  selectedJamatSlug,
  selectedBookId,
  onSelectJamat,
  onSelectBook,
  bookmarks,
  selectedIds,
  selectionMode,
  onToggleSelectionMode,
  onToggleSelectEntry,
  onToggleSelectGroup,
  onPreviewEntry,
  onOpenSubmitModal,
  onOpenAppBanner,
  onNotify,
  onOpenQuestionBank,
  lastViewedId,
  onShowBookmarks,
}: FolderBrowserProps) {
  const [downloadingTxt, setDownloadingTxt] = useState(false);
  const activeJamat = selectedJamatSlug
    ? JAMATS.find((j) => j.slug === selectedJamatSlug) || null
    : null;

  const activeBook = selectedBookId
    ? BOOKS.find((b) => b.id === selectedBookId) || null
    : null;

  // Level 1: Open editorial hairline index of Jamats + 1080x170 banner after every 8 (or at end if < 8)
  if (!activeJamat) {
    const jamatChunks = chunkItems(JAMATS, 8);
    return (
      <section aria-labelledby="folders-heading" className="mx-auto max-w-5xl px-4 py-3 sm:px-6 sm:py-6">
        <h1 id="folders-heading" className="sr-only">
          জামাত তালিকা — {toBn(JAMATS.length)}টি ফোল্ডার, {toBn(ENTRIES.length)}টি প্রশ্ন
        </h1>

        <HomeShortcuts
          lastViewedId={lastViewedId}
          bookmarks={bookmarks}
          onPreviewEntry={onPreviewEntry}
          onShowBookmarks={onShowBookmarks}
        />

        <SubmitQuestionBanner onOpen={onOpenSubmitModal} className="mb-3" />

        <div className="space-y-4">
          {jamatChunks.map((chunk, chunkIndex) => (
            <Fragment key={`jamat-chunk-${chunkIndex}`}>
              <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)] sm:grid sm:grid-cols-2 sm:gap-x-10 sm:divide-y-0 lg:grid-cols-3">
                {chunk.map((jamat) => (
                  <li key={jamat.slug} className="sm:border-b sm:border-[var(--border)]">
                    <a
                      href={jamatPath(jamat.slug)}
                      onClick={linkClick(() => onSelectJamat(jamat.slug))}
                      className="group flex min-h-[72px] w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[var(--surface-subtle)]/45 active:bg-[var(--surface-subtle)]/70 sm:px-2 sm:py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[16px] font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                          {jamat.name}
                        </h2>
                        <p
                          className="font-arabic mt-0.5 py-0.5 text-[15px] leading-[1.75] text-[var(--ink-secondary)]"
                          dir="rtl"
                        >
                          <span className="block text-left">{jamat.arabicName}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                          {jamat.entryCount > 0
                            ? `${toBn(jamat.bookCount)}টি কিতাব · ${toBn(jamat.entryCount)}টি প্রশ্ন`
                            : 'আলাদা প্রশ্নপত্র নেই · আল-হাইআতুল উলয়ায় দেখুন'}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                    </a>
                  </li>
                ))}
              </ul>

              {shouldShowBannerAfterChunk(chunkIndex, chunk.length, JAMATS.length, 8) && (
                <AppBannerCarousel
                  slotIndex={chunkIndex}
                  onSelectApp={onOpenAppBanner}
                  className="py-1"
                />
              )}
            </Fragment>
          ))}
        </div>
      </section>
    );
  }

  // Level 2: Books inside selected Jamat
  if (!activeBook) {
    const jamatBooks = BOOKS.filter((b) => b.jamatSlug === activeJamat.slug);
    const jamatEntries = ENTRIES.filter((e) => e.jamatSlug === activeJamat.slug);
    const textPack = getMarkdownPackByJamat(activeJamat.slug);
    const bookChunks = chunkItems(jamatBooks, 8);

    const handleDownloadJamatTxt = async () => {
      if (blockInAppDownload()) return;
      if (!textPack || downloadingTxt) return;
      setDownloadingTxt(true);
      const res = await downloadTextPack(textPack);
      setDownloadingTxt(false);
      if (res === 'ok') {
        onNotify(`"${textPack.downloadFileName}" ডাউনলোড শুরু হয়েছে।`, 'info');
      } else {
        onNotify('লিখিত প্রশ্নের ফাইলটি এখন পাওয়া যাচ্ছে না।', 'warning');
      }
    };

    return (
      <section aria-label={activeJamat.name} className="mx-auto max-w-5xl px-4 py-3 sm:px-6 sm:py-6">
        {/* Quiet desktop breadcrumb (mobile uses contextual header) */}
        <nav aria-label="ফোল্ডার পথ" className="mb-5 hidden items-center gap-1.5 text-xs text-[var(--ink-muted)] sm:flex">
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
            {toBn(jamatBooks.length)}টি কিতাব · {toBn(jamatEntries.length)}টি প্রশ্ন
          </span>
        </nav>

        {activeJamat.note && (
          <div className="mb-4 flex items-start gap-2.5 border-b border-[var(--border)] pb-3.5 text-sm text-[var(--ink-secondary)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bronze)]" />
            <span>{activeJamat.note}</span>
          </div>
        )}

        {textPack && (
          <div className="mb-2 flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--ink)]">
                এই জামাতের লিখিত প্রশ্ন (.txt)
              </p>
              <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {toBn(textPack.recordCount)}টি প্রশ্ন · {toBn(textPack.sizeLabel)}
              </p>
            </div>
            <button
              type="button"
              disabled={downloadingTxt}
              onClick={handleDownloadJamatTxt}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-50 sm:min-h-[40px]"
            >
              {downloadingTxt ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>ডাউনলোড</span>
            </button>
          </div>
        )}

        <OfflineSaveRow
          entries={jamatEntries}
          className="mb-2 border-b border-[var(--border)] pb-3.5"
        />

        {jamatEntries.length === 0 ? (
          <>
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <BookOpen className="mb-3 h-8 w-8 text-[var(--ink-muted)]" />
              <h2 className="text-base font-semibold text-[var(--ink)]">
                এই জামাতে আলাদা প্রশ্নপত্র নেই
              </h2>
              <p className="mt-1 max-w-md text-sm text-[var(--ink-muted)]">
                {activeJamat.note || 'সংশ্লিষ্ট অন্য জামাতে প্রশ্নগুলো সংরক্ষিত রয়েছে।'}
              </p>
              {activeJamat.slug === 'daura' && (
                <button
                  type="button"
                  onClick={() => onSelectJamat('hiea')}
                  className="mt-5 inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                >
                  <span>হাইআতুল উলয়া খুলুন</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
            <AppBannerCarousel
              slotIndex={0}
              onSelectApp={onOpenAppBanner}
              className="mt-2"
            />
          </>
        ) : (
          <div className="space-y-4">
            {bookChunks.map((chunk, chunkIndex) => (
              <Fragment key={`book-chunk-${chunkIndex}`}>
                <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)] sm:grid sm:grid-cols-2 sm:gap-x-10 sm:divide-y-0 lg:grid-cols-3">
                  {chunk.map((book) => {
                    const yearRange =
                      book.years.length > 0
                        ? `${book.years[book.years.length - 1]}–${book.years[0]}`
                        : 'ফাঁকা';
                    return (
                      <li key={book.id} className="sm:border-b sm:border-[var(--border)]">
                        <a
                          href={bookPath(book.id)}
                          onClick={linkClick(() => onSelectBook(book.id))}
                          className="group flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-[var(--surface-subtle)]/45 active:bg-[var(--surface-subtle)]/70 sm:px-2"
                        >
                          <div className="min-w-0 flex-1">
                            <h2 className="text-[15px] font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-base">
                              {book.name}
                            </h2>
                            {book.arabicName && (
                              <p
                                className="font-arabic mt-0.5 py-0.5 text-[15px] leading-[1.75] text-[var(--ink-secondary)]"
                                dir="rtl"
                              >
                                <span className="block text-left">{book.arabicName}</span>
                              </p>
                            )}
                            <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                              {toBn(book.years.length)}টি প্রশ্ন · {toBn(yearRange)}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                        </a>
                      </li>
                    );
                  })}
                </ul>

                {shouldShowBannerAfterChunk(chunkIndex, chunk.length, jamatBooks.length, 8) && (
                  <AppBannerCarousel
                    slotIndex={chunkIndex}
                    onSelectApp={onOpenAppBanner}
                    className="py-1"
                  />
                )}
              </Fragment>
            ))}
          </div>
        )}
      </section>
    );
  }

  // Level 3: Clean button-free year rows — tapping opens preview modal with all actions
  const bookEntries = ENTRIES.filter((e) => e.bookId === activeBook.id).sort(
    (a, b) => Number(b.year) - Number(a.year)
  );
  const allSelected =
    bookEntries.length > 0 && bookEntries.every((e) => selectedIds.has(e.id));
  const entryChunks = chunkItems(bookEntries, 8);
  const oldestYear = bookEntries[bookEntries.length - 1]?.year;
  const askForOlder = !selectionMode && (
    <button
      type="button"
      onClick={() => onOpenSubmitModal(activeBook.id)}
      className="mt-3 flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[var(--accent)]/60 px-3.5 py-3 text-left transition-colors hover:bg-[var(--accent-soft)]"
    >
      <UploadCloud className="h-5 w-5 shrink-0 text-[var(--accent)]" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-[var(--ink)]">
          {oldestYear
            ? `${toBn(oldestYear)}-এর আগের প্রশ্ন আমাদের কাছে নেই`
            : 'এই কিতাবের কোনো প্রশ্ন আমাদের কাছে নেই'}
        </span>
        <span className="mt-0.5 block text-xs font-semibold text-[var(--accent)]">
          আপনার কাছে থাকলে জমা দিন
        </span>
      </span>
    </button>
  );

  return (
    <section aria-label={activeBook.name} className="mx-auto max-w-3xl px-4 py-3 sm:px-6 sm:py-6">
      {/* Quiet desktop breadcrumb */}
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
        <p
          className="font-arabic mb-2 py-0.5 text-xl leading-[1.8] text-[var(--accent)] sm:text-2xl"
          dir="rtl"
        >
          <span className="block text-left">{activeBook.arabicName}</span>
        </p>
      )}

      {ENABLE_MUMTAHIN_QUESTION_BANK && getBankBook(activeBook.id) && (
        <button
          type="button"
          onClick={onOpenQuestionBank}
          className="mb-3 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-5 text-sm font-semibold text-[var(--accent)] active:scale-[0.99] sm:w-auto"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>নতুন প্রশ্ন বানান</span>
        </button>
      )}

      <OfflineSaveRow entries={bookEntries} className="mb-2" />

      {/* Single toolbar row: count + clear bulk-ZIP action label */}
      <div className="flex min-h-[44px] items-center justify-between gap-2 border-b border-[var(--border-strong)] pb-2 text-xs text-[var(--ink-muted)]">
        {selectionMode ? (
          <button
            type="button"
            onClick={() => onToggleSelectGroup(bookEntries)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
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
            <span>{allSelected ? 'সব বাতিল' : 'সবগুলো নিন'}</span>
          </button>
        ) : (
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {toBn(bookEntries.length)}টি প্রশ্নপত্র
          </span>
        )}

        <button
          type="button"
          onClick={onToggleSelectionMode}
          className={`inline-flex min-h-[40px] cursor-pointer items-center whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
            selectionMode
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
          }`}
        >
          {selectionMode ? 'সম্পন্ন' : 'সিলেক্ট করে ডাউনলোড'}
        </button>
      </div>

      <div className="space-y-4">
        {entryChunks.map((chunk, chunkIndex) => (
          <Fragment key={`year-chunk-${chunkIndex}`}>
            <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
              {chunk.map((entry) => {
                const selected = selectedIds.has(entry.id);
                const bookmarked = bookmarks.has(entry.id);
                return (
                  <li
                    key={entry.id}
                    className={`transition-colors ${
                      selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-subtle)]/45'
                    }`}
                  >
                    {selectionMode ? (
                      <label className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 px-1 sm:px-2">
                        <span className="flex min-w-0 items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => onToggleSelectEntry(entry.id)}
                            className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                          />
                          <span className="font-mono text-[17px] font-semibold text-[var(--ink)] tabular-nums">
                            {toBn(entry.year)}
                          </span>
                          {bookmarked && (
                            <Bookmark
                              className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                              fill="currentColor"
                              aria-label="বুকমার্ক করা"
                            />
                          )}
                        </span>
                        <span className="text-xs text-[var(--ink-muted)]">
                          {selected ? 'বাছাইকৃত' : 'বাছাই'}
                        </span>
                      </label>
                    ) : (
                      <a
                        href={entryPath(entry.id)}
                        onClick={linkClick(() => onPreviewEntry(entry.id, 'pdf'))}
                        className="group flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 px-1 text-left sm:px-2"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-colors group-hover:text-[var(--accent)]" />
                          <span className="font-mono text-[17px] font-semibold text-[var(--ink)] tabular-nums group-hover:text-[var(--accent)]">
                            {toBn(entry.year)}
                          </span>
                          {bookmarked && (
                            <Bookmark
                              className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                              fill="currentColor"
                              aria-label="বুকমার্ক করা"
                            />
                          )}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>

            {chunkIndex === entryChunks.length - 1 && askForOlder}

            {shouldShowBannerAfterChunk(chunkIndex, chunk.length, bookEntries.length, 8) && (
              <AppBannerCarousel
                slotIndex={chunkIndex}
                onSelectApp={onOpenAppBanner}
                className="py-1"
              />
            )}
          </Fragment>
        ))}
      </div>

    </section>
  );
}
