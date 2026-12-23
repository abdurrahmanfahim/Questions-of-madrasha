import { useMemo, useState } from 'react';
import { Download, FolderArchive, Calendar, Layers, Bookmark } from 'lucide-react';
import {
  JAMATS,
  ENTRIES,
  ALL_YEARS,
  ACTIVE_JAMAT_COUNT,
  YEAR_RANGE_LABEL,
  type QuestionEntry,
} from '../data/catalog';
import { AppsPromoStrip } from './AppsPromoStrip';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';

interface DownloadsViewProps {
  bookmarks: Set<string>;
  onZipDownload: (entries: QuestionEntry[], fileName: string, title: string) => void;
  onGoToAllQuestions: () => void;
  onOpenAppsModal: () => void;
  onOpenSubmitModal: () => void;
}

const ACTIVE_JAMATS = JAMATS.filter((j) => j.entryCount > 0);

export function DownloadsView({
  bookmarks,
  onZipDownload,
  onGoToAllQuestions,
  onOpenAppsModal,
  onOpenSubmitModal,
}: DownloadsViewProps) {
  const [selectedYear, setSelectedYear] = useState<string>(ALL_YEARS[0] || '');
  const [selectedJamatSlug, setSelectedJamatSlug] = useState<string>(ACTIVE_JAMATS[0]?.slug || '');

  const yearEntries = useMemo(
    () => ENTRIES.filter((e) => e.year === selectedYear),
    [selectedYear]
  );

  const selectedJamat = useMemo(
    () => ACTIVE_JAMATS.find((j) => j.slug === selectedJamatSlug) || null,
    [selectedJamatSlug]
  );

  const jamatEntries = useMemo(
    () => ENTRIES.filter((e) => e.jamatSlug === selectedJamatSlug),
    [selectedJamatSlug]
  );

  const bookmarkedEntries = useMemo(
    () => ENTRIES.filter((e) => bookmarks.has(e.id)),
    [bookmarks]
  );

  return (
    <section aria-labelledby="downloads-heading" className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <h1 id="downloads-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
          ZIP ডাউনলোড
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          সব ZIP ফাইল সরাসরি আপনার ব্রাউজারেই তৈরি হয়।
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* All Questions */}
        <article className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
              <FolderArchive className="h-4 w-4" />
              <span>সম্পূর্ণ সংকলন</span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">সব প্রশ্ন একসাথে</h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)] tabular-nums">
              {ACTIVE_JAMAT_COUNT}টি জামাতের {ENTRIES.length}টি প্রশ্ন ({YEAR_RANGE_LABEL})।
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onZipDownload(ENTRIES, 'মাখযানুল-আসইলাহ-সকল-প্রশ্ন.zip', 'সকল প্রশ্নপত্র (ZIP)')
            }
            className="mt-5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Download className="h-4 w-4" />
            <span>সব প্রশ্ন (ZIP)</span>
          </button>
        </article>

        {/* Bookmarked Questions */}
        <article className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--bronze)]">
              <Bookmark className="h-4 w-4" />
              <span>সংরক্ষিত তালিকা</span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">বুকমার্ককৃত প্রশ্ন</h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)] tabular-nums">
              {bookmarkedEntries.length > 0
                ? `আপনার সেভ করা ${bookmarkedEntries.length}টি প্রশ্ন।`
                : 'এখনো কোনো প্রশ্ন বুকমার্ক করা হয়নি।'}
            </p>
          </div>
          {bookmarkedEntries.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                onZipDownload(
                  bookmarkedEntries,
                  `মাখযানুল-আসইলাহ-বুকমার্ক-${bookmarkedEntries.length}.zip`,
                  `বুকমার্ককৃত ${bookmarkedEntries.length}টি প্রশ্ন (ZIP)`
                )
              }
              className="mt-5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Download className="h-4 w-4" />
              <span>বুকমার্ক ZIP</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToAllQuestions}
              className="mt-5 inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-4 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              প্রশ্ন ব্রাউজ করুন
            </button>
          )}
        </article>

        {/* By Year */}
        <article className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
              <Calendar className="h-4 w-4" />
              <span>সাল অনুযায়ী</span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">নির্দিষ্ট বছরের প্রশ্ন</h2>
            <div className="mt-3 flex items-center gap-2.5">
              <select
                aria-label="বছর নির্বাচন করুন"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="h-10 flex-1 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 font-mono text-sm text-[var(--ink)] tabular-nums outline-none focus:border-[var(--accent)]"
              >
                {ALL_YEARS.map((year) => (
                  <option key={year} value={year}>
                    {year} সাল
                  </option>
                ))}
              </select>
              <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {yearEntries.length}টি
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onZipDownload(
                yearEntries,
                `মাখযানুল-আসইলাহ-${selectedYear}.zip`,
                `${selectedYear} সালের সব প্রশ্ন (ZIP)`
              )
            }
            className="mt-5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Download className="h-4 w-4" />
            <span>{selectedYear} সালের ZIP</span>
          </button>
        </article>

        {/* By Jamat */}
        <article className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
              <Layers className="h-4 w-4" />
              <span>জামাত অনুযায়ী</span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">নির্দিষ্ট জামাতের প্রশ্ন</h2>
            <div className="mt-3 flex items-center gap-2.5">
              <select
                aria-label="জামাত নির্বাচন করুন"
                value={selectedJamatSlug}
                onChange={(e) => setSelectedJamatSlug(e.target.value)}
                className="h-10 min-w-0 flex-1 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              >
                {ACTIVE_JAMATS.map((jamat) => (
                  <option key={jamat.slug} value={jamat.slug}>
                    {jamat.name}
                  </option>
                ))}
              </select>
              <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {jamatEntries.length}টি
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!selectedJamat) return;
              onZipDownload(
                jamatEntries,
                `${selectedJamat.name}-সকল-প্রশ্ন.zip`,
                `${selectedJamat.name} — সব প্রশ্ন (ZIP)`
              );
            }}
            className="mt-5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Download className="h-4 w-4" />
            <span>জামাতের ZIP</span>
          </button>
        </article>
      </div>

      <SubmitQuestionBanner onOpen={onOpenSubmitModal} className="mt-6" />

      <AppsPromoStrip onOpen={onOpenAppsModal} className="mt-4" />
    </section>
  );
}
