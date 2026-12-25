import { toBn } from '../utils/bn';
import {
  Eye,
  FileText,
  Download,
  Bookmark,
  CheckSquare,
  Square,
  X,
  Loader2,
} from 'lucide-react';
import { type QuestionEntry } from '../data/catalog';
import { canOpenInMumtahin, MUMTAHIN_LOGO_PATH } from '../utils/mumtahinHandoff';
import { BottomSheet } from './BottomSheet';

interface QuestionActionSheetProps {
  entry: QuestionEntry | null;
  isBookmarked: boolean;
  isSelected: boolean;
  downloadingPdf: boolean;
  downloadingMd: boolean;
  openingMumtahin: boolean;
  onClose: () => void;
  onPreview: (entryId: string, mode: 'pdf' | 'markdown') => void;
  onDownloadPdf: (entry: QuestionEntry) => void;
  onDownloadMd: (entry: QuestionEntry) => void;
  onToggleBookmark: (entryId: string) => void;
  onToggleSelect: (entryId: string) => void;
  onOpenInMumtahin: (entryId: string) => void;
}

export function QuestionActionSheet({
  entry,
  isBookmarked,
  isSelected,
  downloadingPdf,
  downloadingMd,
  openingMumtahin,
  onClose,
  onPreview,
  onDownloadPdf,
  onDownloadMd,
  onToggleBookmark,
  onToggleSelect,
  onOpenInMumtahin,
}: QuestionActionSheetProps) {
  if (!entry) return null;

  const showMumtahin = canOpenInMumtahin(entry.id);

  const runAndClose = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <BottomSheet
      isOpen={Boolean(entry)}
      onClose={onClose}
      ariaLabel={`${entry.bookName} ${toBn(entry.year)} বিকল্পসমূহ`}
      zIndexClass="z-[70]"
      maxWidthClass="max-w-md"
      bodyClassName="px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-2 sm:px-4 sm:pb-4"
      header={
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 pb-3 pt-1 sm:px-5 sm:pt-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-[var(--ink)]">
              {entry.bookName} — {entry.year}
            </h2>
            <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
              {entry.jamatName}
              {entry.arabicName ? (
                <>
                  {' '}
                  ·{' '}
                  <span className="font-arabic text-sm" dir="rtl">
                    {entry.arabicName}
                  </span>
                </>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {/* Group 1: View */}
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--canvas)]/60">
          <button
            type="button"
            onClick={() => runAndClose(() => onPreview(entry.id, 'pdf'))}
            className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)]"
          >
            <Eye className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span className="flex-1">PDF প্রিভিউ দেখুন</span>
          </button>
          <div className="border-t border-[var(--border)]" />
          <button
            type="button"
            onClick={() => runAndClose(() => onPreview(entry.id, 'markdown'))}
            className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)]"
          >
            <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span className="flex-1">মার্কডাউন টেক্সট (.md) পড়ুন</span>
          </button>
        </div>

        {/* Group 2: Download */}
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--canvas)]/60">
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={() => runAndClose(() => onDownloadPdf(entry))}
            className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)] disabled:opacity-50"
          >
            {downloadingPdf ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
            ) : (
              <Download className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
            )}
            <span className="flex-1">PDF ডাউনলোড করুন</span>
          </button>
          <div className="border-t border-[var(--border)]" />
          <button
            type="button"
            disabled={downloadingMd}
            onClick={() => runAndClose(() => onDownloadMd(entry))}
            className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)] disabled:opacity-50"
          >
            {downloadingMd ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
            ) : (
              <FileText className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
            )}
            <span className="flex-1">মার্কডাউন (.md) ডাউনলোড করুন</span>
          </button>
        </div>

        {/* Group 3: Organize / Save / Mumtahin */}
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--canvas)]/60">
          {showMumtahin && (
            <>
              <button
                type="button"
                disabled={openingMumtahin}
                onClick={() => runAndClose(() => onOpenInMumtahin(entry.id))}
                className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)] disabled:opacity-50"
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-white p-0.5 ring-1 ring-black/10">
                  {openingMumtahin ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                  ) : (
                    <img
                      src={MUMTAHIN_LOGO_PATH}
                      alt=""
                      width={16}
                      height={16}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  )}
                </span>
                <span className="flex-1">মুমতাহিনে তৈরি করুন</span>
              </button>
              <div className="border-t border-[var(--border)]" />
            </>
          )}

          <button
            type="button"
            onClick={() => runAndClose(() => onToggleBookmark(entry.id))}
            className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)]"
          >
            <Bookmark
              className={`h-4 w-4 shrink-0 ${
                isBookmarked ? 'text-[var(--bronze)]' : 'text-[var(--ink-secondary)]'
              }`}
              fill={isBookmarked ? 'currentColor' : 'none'}
            />
            <span className="flex-1">
              {isBookmarked ? 'বুকমার্ক থেকে সরান' : 'বুকমার্কে সংরক্ষণ করুন'}
            </span>
          </button>
          <div className="border-t border-[var(--border)]" />
          <button
            type="button"
            onClick={() => runAndClose(() => onToggleSelect(entry.id))}
            className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)]"
          >
            {isSelected ? (
              <CheckSquare className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            ) : (
              <Square className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
            )}
            <span className="flex-1">
              {isSelected ? 'ZIP নির্বাচন থেকে বাদ দিন' : 'ZIP-এর জন্য নির্বাচন করুন'}
            </span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
