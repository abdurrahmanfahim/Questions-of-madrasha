import { useEffect, useState } from 'react';
import { X, ArrowLeft, Download, ExternalLink, ChevronLeft, ChevronRight, FileQuestion, Bookmark } from 'lucide-react';
import { buildEncodedFileUrl, type QuestionEntry } from '../data/catalog';
import { downloadSinglePdf } from '../utils/zipDownloader';
import { AppsPromoStrip } from './AppsPromoStrip';

interface PdfPreviewModalProps {
  entry: QuestionEntry | null;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  canPrev: boolean;
  canNext: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (entryId: string) => void;
  onOpenAppsModal: () => void;
}

type CheckStatus = 'checking' | 'available' | 'missing';

export function PdfPreviewModal({
  entry,
  onClose,
  onNavigate,
  canPrev,
  canNext,
  isBookmarked,
  onToggleBookmark,
  onOpenAppsModal,
}: PdfPreviewModalProps) {
  const [status, setStatus] = useState<CheckStatus>('checking');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!entry) return;
    let cancelled = false;
    setStatus('checking');
    setDownloadNotice(null);

    const url = buildEncodedFileUrl(entry.relativePath);
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const ct = res.headers.get('content-type') || '';
        if (res.ok && !ct.includes('text/html')) {
          setStatus('available');
        } else {
          setStatus('missing');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('missing');
      });

    return () => {
      cancelled = true;
    };
  }, [entry]);

  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && canPrev) onNavigate('prev');
      if (e.key === 'ArrowRight' && canNext) onNavigate('next');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, canPrev, canNext, onClose, onNavigate]);

  if (!entry) return null;

  const fileUrl = buildEncodedFileUrl(entry.relativePath);

  const handleDownload = async () => {
    setDownloadNotice(null);
    const result = await downloadSinglePdf(entry);
    if (result === 'missing') {
      setDownloadNotice('ফাইলটি এখনো public ফোল্ডারে আপলোড করা হয়নি।');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-0 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="nav-fade-in flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden rounded-none border-0 border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:h-[88vh] sm:rounded-xl sm:border">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-2 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--surface-subtle)] sm:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2
                id="pdf-preview-title"
                className="truncate text-sm font-semibold text-[var(--ink)] sm:text-lg"
              >
                {entry.bookName} — {entry.year}
              </h2>
            <p className="truncate text-xs text-[var(--ink-muted)]">
              {entry.jamatName}
              {entry.arabicName ? (
                <>
                  {' '}
                  · <span className="font-arabic text-sm" dir="rtl">{entry.arabicName}</span>
                </>
              ) : null}
            </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(entry.id)}
              aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                isBookmarked
                  ? 'border-[var(--bronze)] bg-[var(--surface-subtle)] text-[var(--bronze)]'
                  : 'border-[var(--border)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] sm:px-4 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span>ডাউনলোড</span>
            </button>
            {status === 'available' && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                aria-label="নতুন ট্যাবে খুলুন"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)] sm:inline-flex"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {downloadNotice && (
          <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-6 py-2 text-xs text-[var(--danger)]">
            {downloadNotice}
          </div>
        )}

        <div className="relative flex-1 bg-[var(--surface-subtle)]">
          {status === 'checking' && (
            <div className="flex h-full items-center justify-center text-sm text-[var(--ink-muted)]">
              প্রশ্নপত্র যাচাই করা হচ্ছে...
            </div>
          )}

          {status === 'available' && (
            <iframe
              src={fileUrl}
              title={entry.fileName}
              className="h-full w-full border-0"
            />
          )}

          {status === 'missing' && (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <FileQuestion className="mb-4 h-12 w-12 text-[var(--ink-muted)]" />
              <h3 className="mb-2 text-lg font-semibold text-[var(--ink)]">
                এই PDF ফাইলটি এখনো আপলোড করা হয়নি
              </h3>
              <p className="mb-5 max-w-lg text-sm leading-relaxed text-[var(--ink-muted)]">
                আপনার ডাউনলোড করা প্রশ্ন ফোল্ডারটি রিপোজিটরির{' '}
                <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                  public/
                </code>{' '}
                ফোল্ডারের ভেতরে নিচের ঠিকানায় রাখলেই প্রিভিউ ও ডাউনলোড স্বয়ংক্রিয়ভাবে চালু হয়ে যাবে:
              </p>
              <div className="max-w-full overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-mono text-xs text-[var(--ink)]">
                public/{entry.relativePath}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-2.5 text-xs text-[var(--ink-muted)] sm:px-6">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => onNavigate('prev')}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>আগের প্রশ্ন</span>
          </button>
          <span className="hidden truncate font-mono tabular-nums sm:inline">
            {entry.fileName}
          </span>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => onNavigate('next')}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>পরের প্রশ্ন</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <AppsPromoStrip onOpen={onOpenAppsModal} variant="compact" />
      </div>
    </div>
  );
}
