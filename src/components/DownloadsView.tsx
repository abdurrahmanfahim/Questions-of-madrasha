import { blockInAppDownload } from '../utils/inApp';
import { toBn } from '../utils/bn';
import { useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import {
  JAMATS,
  ENTRIES,
  ALL_YEARS,
  ACTIVE_JAMAT_COUNT,
  YEAR_RANGE_LABEL,
  type QuestionEntry,
} from '../data/catalog';
import type { PromotedApp } from '../data/siteConfig';
import {
  MARKDOWN_PACKS,
  TOTAL_MARKDOWN_RECORDS,
  TOTAL_MARKDOWN_SIZE_LABEL,
  type MarkdownPack,
} from '../data/exportResources';
import { downloadAllTextZip, downloadTextPack } from '../utils/markdownDownloader';
import { AppBannerCarousel } from './AppBannerCarousel';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';
import { OfflineSaveRow } from './OfflineSaveRow';

interface DownloadsViewProps {
  bookmarks: Set<string>;
  onZipDownload: (entries: QuestionEntry[], fileName: string, title: string) => void;
  onGoToAllQuestions: () => void;
  onOpenAppBanner: (appId: PromotedApp['id']) => void;
  onOpenSubmitModal: () => void;
  onNotify: (message: string, tone?: 'info' | 'warning') => void;
}

const ACTIVE_JAMATS = JAMATS.filter((j) => j.entryCount > 0);

export function DownloadsView({
  bookmarks,
  onZipDownload,
  onGoToAllQuestions,
  onOpenAppBanner,
  onOpenSubmitModal,
  onNotify,
}: DownloadsViewProps) {
  const [selectedYear, setSelectedYear] = useState<string>(ALL_YEARS[0] || '');
  const [selectedJamatSlug, setSelectedJamatSlug] = useState<string>(ACTIVE_JAMATS[0]?.slug || '');
  const [busyTxtId, setBusyTxtId] = useState<string | null>(null);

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

  const handleDownloadTxtPack = async (pack: MarkdownPack) => {
    if (blockInAppDownload()) return;
    setBusyTxtId(pack.id);
    const result = await downloadTextPack(pack);
    setBusyTxtId(null);
    if (result === 'ok') {
      onNotify(`"${pack.downloadFileName}" ডাউনলোড শুরু হয়েছে।`, 'info');
    } else {
      onNotify('লিখিত প্রশ্নের ফাইলটি এখন পাওয়া যাচ্ছে না।', 'warning');
    }
  };

  const handleDownloadAllTxtZip = async () => {
    if (blockInAppDownload()) return;
    setBusyTxtId('all-txt-zip');
    const result = await downloadAllTextZip(MARKDOWN_PACKS);
    setBusyTxtId(null);
    if (result.added > 0) {
      onNotify(
        `${result.added}টি লিখিত প্রশ্ন ফাইল (.txt) ZIP আকারে ডাউনলোড শুরু হয়েছে।`,
        'info'
      );
    } else {
      onNotify('লিখিত প্রশ্ন ফাইলগুলো তৈরি করা যায়নি।', 'warning');
    }
  };

  return (
    <section aria-labelledby="downloads-heading" className="mx-auto max-w-3xl px-4 py-4 sm:px-6 sm:py-7">
      <h1 id="downloads-heading" className="sr-only">
        ডাউনলোড ও ফরম্যাট
      </h1>
      <p className="mb-6 text-sm leading-relaxed text-[var(--ink-muted)]">
        সব PDF সংকলন (ZIP) ও লিখিত প্রশ্ন (.txt) ফাইল সরাসরি আপনার ব্রাউজারেই তৈরি হয়।
      </p>

      {/* Section 1: PDF ZIP Archives (clean hairline ledger) */}
      <div className="mb-1 border-b border-[var(--border-strong)] pb-2">
        <h2 className="text-sm font-bold text-[var(--ink)]">PDF সংকলন (ZIP)</h2>
      </div>

      <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
        {/* All Questions */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[var(--ink)]">সব প্রশ্ন একসাথে</h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums sm:text-sm">
              {toBn(ACTIVE_JAMAT_COUNT)}টি জামাত · {toBn(ENTRIES.length)}টি প্রশ্ন · {toBn(YEAR_RANGE_LABEL)}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onZipDownload(ENTRIES, 'মাখযানুল-আসইলাহ-সকল-প্রশ্ন.zip', 'সকল প্রশ্নপত্র (ZIP)')
            }
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] active:scale-95 sm:h-10"
          >
            <Download className="h-4 w-4" />
            <span>সব প্রশ্ন (ZIP)</span>
          </button>
        </div>

        <OfflineSaveRow entries={bookmarkedEntries} className="py-2" />

        {/* Bookmarked Questions */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[var(--ink)]">বুকমার্ককৃত প্রশ্ন</h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums sm:text-sm">
              {bookmarkedEntries.length > 0
                ? `আপনার সংরক্ষিত ${toBn(bookmarkedEntries.length)}টি প্রশ্ন।`
                : 'এখনো কোনো প্রশ্ন বুকমার্ক করা হয়নি।'}
            </p>
          </div>
          {bookmarkedEntries.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                onZipDownload(
                  bookmarkedEntries,
                  `মাখযানুল-আসইলাহ-বুকমার্ক-${bookmarkedEntries.length}.zip`,
                  `বুকমার্ককৃত ${toBn(bookmarkedEntries.length)}টি প্রশ্ন (ZIP)`
                )
              }
              className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:h-10"
            >
              <Download className="h-4 w-4" />
              <span>বুকমার্ক ZIP</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToAllQuestions}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] sm:min-h-[40px]"
            >
              প্রশ্ন ব্রাউজ করুন
            </button>
          )}
        </div>

        {/* By Year */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-[var(--ink)]">নির্দিষ্ট বছরের প্রশ্ন</h3>
            <div className="mt-2 flex items-center gap-2.5 sm:max-w-xs">
              <select
                aria-label="বছর বাছাই করুন"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="h-11 flex-1 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-sm text-[var(--ink)] tabular-nums outline-none focus:border-[var(--accent)] sm:h-10"
              >
                {ALL_YEARS.map((year) => (
                  <option key={year} value={year}>
                    {toBn(year)} সাল
                  </option>
                ))}
              </select>
              <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {toBn(yearEntries.length)}টি
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onZipDownload(
                yearEntries,
                `মাখযানুল-আসইলাহ-${selectedYear}.zip`,
                `${toBn(selectedYear)} সালের সব প্রশ্ন (ZIP)`
              )
            }
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:h-10"
          >
            <Download className="h-4 w-4" />
            <span>{toBn(selectedYear)} সালের ZIP</span>
          </button>
        </div>

        {/* By Jamat */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-[var(--ink)]">নির্দিষ্ট জামাতের প্রশ্ন</h3>
            <div className="mt-2 flex items-center gap-2.5 sm:max-w-sm">
              <select
                aria-label="জামাত বাছাই করুন"
                value={selectedJamatSlug}
                onChange={(e) => setSelectedJamatSlug(e.target.value)}
                className="h-11 min-w-0 flex-1 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)] sm:h-10"
              >
                {ACTIVE_JAMATS.map((jamat) => (
                  <option key={jamat.slug} value={jamat.slug}>
                    {jamat.name}
                  </option>
                ))}
              </select>
              <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {toBn(jamatEntries.length)}টি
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
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:h-10"
          >
            <Download className="h-4 w-4" />
            <span>জামাতের ZIP</span>
          </button>
        </div>
      </div>

      {/* Section 2: Plain Text (.txt) Packs */}
      <div className="mt-9 mb-1 flex items-baseline justify-between gap-3 border-b border-[var(--border-strong)] pb-2">
        <h2 className="text-sm font-bold text-[var(--ink)]">লিখিত প্রশ্ন (.txt)</h2>
        <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
          {TOTAL_MARKDOWN_RECORDS}টি · {TOTAL_MARKDOWN_SIZE_LABEL}
        </span>
      </div>

      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] py-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-[var(--ink)]">
            সব জামাতের লিখিত প্রশ্ন একসাথে
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)] sm:text-sm">
            যেকোনো মোবাইলে সহজে খোলা, পড়া ও কপি করার জন্য পরিষ্কার .txt ফাইল।
          </p>
        </div>
        <button
          type="button"
          disabled={busyTxtId !== null}
          onClick={handleDownloadAllTxtZip}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:h-10"
        >
          {busyTxtId === 'all-txt-zip' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>সব লিখিত প্রশ্ন (ZIP)</span>
        </button>
      </div>

      <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)] sm:grid sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
        {MARKDOWN_PACKS.map((pack) => {
          const busy = busyTxtId === pack.id;
          return (
            <li
              key={pack.id}
              className="flex min-h-[56px] items-center justify-between gap-3 py-2.5 sm:border-b sm:border-[var(--border)]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--ink)]">
                  {pack.shortLabel}
                </p>
                <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  {toBn(pack.recordCount)}টি · {toBn(pack.sizeLabel)}
                </p>
              </div>
              <button
                type="button"
                disabled={busyTxtId !== null}
                onClick={() => handleDownloadTxtPack(pack)}
                aria-label={`${pack.jamatName} লিখিত প্রশ্ন (.txt) ডাউনলোড`}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-50 sm:min-h-[38px]"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>.txt</span>
              </button>
            </li>
          );
        })}
      </ul>

      <AppBannerCarousel slotIndex={0} onSelectApp={onOpenAppBanner} className="mt-6" />

      <SubmitQuestionBanner onOpen={onOpenSubmitModal} className="mt-5" />
    </section>
  );
}
