import { useMemo, useState } from 'react';
import { Download, FolderArchive, Calendar, Layers, Bookmark, FileText, Loader2 } from 'lucide-react';
import {
  JAMATS,
  ENTRIES,
  ALL_YEARS,
  ACTIVE_JAMAT_COUNT,
  YEAR_RANGE_LABEL,
  type QuestionEntry,
} from '../data/catalog';
import {
  MARKDOWN_PACKS,
  TOTAL_MARKDOWN_RECORDS,
  TOTAL_MARKDOWN_SIZE_LABEL,
  type MarkdownPack,
} from '../data/exportResources';
import { downloadAllMarkdownZip, downloadMarkdownPack } from '../utils/markdownDownloader';
import { AppsPromoStrip } from './AppsPromoStrip';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';

interface DownloadsViewProps {
  bookmarks: Set<string>;
  onZipDownload: (entries: QuestionEntry[], fileName: string, title: string) => void;
  onGoToAllQuestions: () => void;
  onOpenAppsModal: () => void;
  onOpenSubmitModal: () => void;
  onNotify: (message: string, tone?: 'info' | 'warning') => void;
}

const ACTIVE_JAMATS = JAMATS.filter((j) => j.entryCount > 0);

export function DownloadsView({
  bookmarks,
  onZipDownload,
  onGoToAllQuestions,
  onOpenAppsModal,
  onOpenSubmitModal,
  onNotify,
}: DownloadsViewProps) {
  const [selectedYear, setSelectedYear] = useState<string>(ALL_YEARS[0] || '');
  const [selectedJamatSlug, setSelectedJamatSlug] = useState<string>(ACTIVE_JAMATS[0]?.slug || '');
  const [busyMdId, setBusyMdId] = useState<string | null>(null);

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

  const handleDownloadMdPack = async (pack: MarkdownPack) => {
    setBusyMdId(pack.id);
    const result = await downloadMarkdownPack(pack);
    setBusyMdId(null);
    if (result === 'ok') {
      onNotify(`"${pack.downloadFileName}" ডাউনলোড শুরু হয়েছে।`, 'info');
    } else {
      onNotify('মার্কডাউন ফাইলটি পাওয়া যায়নি। পরে আবার চেষ্টা করুন।', 'warning');
    }
  };

  const handleDownloadAllMdZip = async () => {
    setBusyMdId('all-md-zip');
    const result = await downloadAllMarkdownZip(MARKDOWN_PACKS);
    setBusyMdId(null);
    if (result.added > 0) {
      onNotify(
        `${result.added}টি মার্কডাউন ফাইল ZIP আকারে ডাউনলোড শুরু হয়েছে।`,
        'info'
      );
    } else {
      onNotify('মার্কডাউন ফাইলগুলো তৈরি করা যায়নি।', 'warning');
    }
  };

  return (
    <section aria-labelledby="downloads-heading" className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <h1 id="downloads-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
          ডাউনলোড ও ফরম্যাট
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          সব PDF ZIP ও মার্কডাউন (.md) ফাইল সরাসরি আপনার ব্রাউজারেই তৈরি হয়।
        </p>
      </div>

      {/* Section 1: PDF ZIP Archives */}
      <div className="mb-3 flex items-center gap-2">
        <FolderArchive className="h-4 w-4 text-[var(--accent)]" />
        <h2 className="text-sm font-bold text-[var(--ink)]">PDF সংকলন (ZIP)</h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* All Questions */}
        <article className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
              <FolderArchive className="h-4 w-4" />
              <span>সম্পূর্ণ সংকলন</span>
            </div>
            <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">সব প্রশ্ন একসাথে</h3>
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
            <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">বুকমার্ককৃত প্রশ্ন</h3>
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
            <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">নির্দিষ্ট বছরের প্রশ্ন</h3>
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
            <h3 className="mt-2 text-lg font-bold text-[var(--ink)]">নির্দিষ্ট জামাতের প্রশ্ন</h3>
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

      {/* Section 2: Extensible Text & Markdown Formats */}
      <div className="mt-9 mb-3 flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-sm font-bold text-[var(--ink)]">মার্কডাউন ও টেক্সট ফরম্যাট (.md)</h2>
        </div>
        <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
          {TOTAL_MARKDOWN_RECORDS}টি প্রশ্ন · {TOTAL_MARKDOWN_SIZE_LABEL}
        </span>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-[var(--ink)]">
              সব জামাতের মার্কডাউন একসাথে
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] sm:text-sm">
              খোঁজা, কপি, নোট বা স্টাডি অ্যাপে ব্যবহারের জন্য পরিষ্কার ইউনিকোড টেক্সট (.md)।
            </p>
          </div>
          <button
            type="button"
            disabled={busyMdId !== null}
            onClick={handleDownloadAllMdZip}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busyMdId === 'all-md-zip' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>সব মার্কডাউন (ZIP)</span>
          </button>
        </div>

        <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {MARKDOWN_PACKS.map((pack) => {
            const busy = busyMdId === pack.id;
            return (
              <li
                key={pack.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--canvas)]/70 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--ink)]">
                    {pack.shortLabel}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    {pack.recordCount}টি প্রশ্ন · {pack.sizeLabel}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyMdId !== null}
                  onClick={() => handleDownloadMdPack(pack)}
                  aria-label={`${pack.jamatName} মার্কডাউন ডাউনলোড`}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>.md</span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)]">
          ভবিষ্যতে এখানে আরও ডাউনলোড ফরম্যাট (যেমন JSON, TXT ইত্যাদি) যুক্ত করা হবে।
        </p>
      </div>

      <SubmitQuestionBanner onOpen={onOpenSubmitModal} className="mt-6" />

      <AppsPromoStrip onOpen={onOpenAppsModal} className="mt-4" />
    </section>
  );
}

