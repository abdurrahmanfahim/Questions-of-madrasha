import { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  ArrowLeft,
  Download,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  Bookmark,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  AlertCircle,
  FileText,
  Copy,
  Check,
  MoreVertical,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { buildEncodedFileUrl, type QuestionEntry } from '../data/catalog';
import { downloadSinglePdf } from '../utils/zipDownloader';
import {
  downloadEntryMarkdown,
  fetchEntryMarkdown,
  getEntryMarkdownFileName,
} from '../utils/markdownDownloader';
import { MarkdownViewer } from './MarkdownViewer';
import { AppsPromoStrip } from './AppsPromoStrip';
import { MumtahinButton } from './MumtahinButton';
import { canOpenInMumtahin } from '../utils/mumtahinHandoff';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type PreviewMode = 'pdf' | 'markdown';

interface PdfPreviewModalProps {
  entry: QuestionEntry | null;
  initialMode?: PreviewMode;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  canPrev: boolean;
  canNext: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (entryId: string) => void;
  onOpenAppsModal: () => void;
  onOpenInMumtahin: (entryId: string) => void;
  openingMumtahinEntryId: string | null;
}

type ViewerStatus = 'loading' | 'ready' | 'missing' | 'error';

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;

// In-memory cache for individual Markdown texts within the current session
const markdownCache = new Map<string, string>();

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
}

function PdfPageCanvas({ pdfDoc, pageNumber, containerWidth, zoom }: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);
  const [renderFailed, setRenderFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let renderTask: RenderTask | null = null;
    setRendering(true);
    setRenderFailed(false);

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const horizontalPadding = containerWidth < 640 ? 16 : 48;
        const targetWidth = Math.max(240, Math.min(containerWidth - horizontalPadding, 920)) * zoom;
        const scale = targetWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const viewport = page.getViewport({ scale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });

        await renderTask.promise;
        if (!cancelled) setRendering(false);
      } catch (err) {
        if (cancelled) return;
        const name = (err as { name?: string })?.name;
        if (name === 'RenderingCancelledException') return;
        setRendering(false);
        setRenderFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom]);

  return (
    <div className="relative mx-auto w-fit overflow-hidden rounded-md bg-white shadow-md ring-1 ring-black/10">
      <canvas ref={canvasRef} className="block max-w-none" />
      {rendering && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        </div>
      )}
      {renderFailed && (
        <div className="flex h-40 w-64 items-center justify-center p-4 text-center text-xs text-neutral-600">
          পৃষ্ঠা {pageNumber} লোড করতে সমস্যা হয়েছে।
        </div>
      )}
    </div>
  );
}

export function PdfPreviewModal({
  entry,
  initialMode = 'pdf',
  onClose,
  onNavigate,
  canPrev,
  canNext,
  isBookmarked,
  onToggleBookmark,
  onOpenAppsModal,
  onOpenInMumtahin,
  openingMumtahinEntryId,
}: PdfPreviewModalProps) {
  const [mode, setMode] = useState<PreviewMode>(initialMode);
  const [status, setStatus] = useState<ViewerStatus>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 390
  );

  // Markdown preview state
  const [mdStatus, setMdStatus] = useState<ViewerStatus>('loading');
  const [mdText, setMdText] = useState<string | null>(null);
  const [mdCopied, setMdCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  // Sync initialMode whenever the modal opens freshly (preserve user's chosen mode across prev/next)
  useEffect(() => {
    if (entry && !wasOpenRef.current) {
      setMode(initialMode);
      wasOpenRef.current = true;
    } else if (!entry) {
      wasOpenRef.current = false;
    }
  }, [entry, initialMode]);

  // Reset scroll and menu when switching modes or entries
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
    setDownloadNotice(null);
    setMdCopied(false);
    setMenuOpen(false);
  }, [mode, entry]);

  // Close overflow menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  // Track viewer container width for crisp fit-width rendering on rotation/resize
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };

    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [entry, status, mode]);

  // Fetch PDF only when in PDF mode
  useEffect(() => {
    if (!entry || mode !== 'pdf') return;
    let cancelled = false;
    let currentTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    let currentBlobUrl: string | null = null;
    const abortController = new AbortController();

    setStatus('loading');
    setErrorMsg(null);
    setPdfDoc(null);
    setNumPages(0);
    setZoom(1);
    setBlobUrl(null);

    const fileUrl = buildEncodedFileUrl(entry.relativePath);

    (async () => {
      try {
        const res = await fetch(fileUrl, { signal: abortController.signal });
        const contentType = res.headers.get('content-type') || '';

        if (!res.ok || contentType.includes('text/html')) {
          if (!cancelled) {
            if (res.status === 404 || contentType.includes('text/html')) {
              setStatus('missing');
            } else {
              setStatus('error');
              setErrorMsg(`প্রশ্নপত্র লোড করা যায়নি (HTTP ${res.status})।`);
            }
          }
          return;
        }

        const buffer = await res.arrayBuffer();
        if (cancelled) return;

        if (buffer.byteLength === 0) {
          setStatus('missing');
          return;
        }

        const pdfBlob = new Blob([buffer], { type: 'application/pdf' });
        currentBlobUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(currentBlobUrl);

        const dataCopy = new Uint8Array(buffer.slice(0));
        const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
        currentTask = loadingTask;
        const doc = await loadingTask.promise;

        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        if ((err as { name?: string })?.name === 'AbortError') return;
        setStatus('error');
        setErrorMsg('PDF ফাইলটি পড়া যায়নি। অনুগ্রহ করে ডাউনলোড বাটনে ট্যাপ করে দেখুন।');
      }
    })();

    return () => {
      cancelled = true;
      abortController.abort();
      if (currentTask) {
        void currentTask.destroy();
      }
      if (currentBlobUrl) {
        URL.revokeObjectURL(currentBlobUrl);
      }
    };
  }, [entry, mode]);

  // Fetch individual Markdown text when in Markdown mode
  useEffect(() => {
    if (!entry || mode !== 'markdown') return;
    const cached = markdownCache.get(entry.id);
    if (cached) {
      setMdText(cached);
      setMdStatus('ready');
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    setMdStatus('loading');
    setMdText(null);

    (async () => {
      try {
        const text = await fetchEntryMarkdown(entry.id, abortController.signal);
        if (cancelled) return;
        if (!text) {
          setMdStatus('missing');
          return;
        }
        markdownCache.set(entry.id, text);
        setMdText(text);
        setMdStatus('ready');
      } catch (err) {
        if (cancelled) return;
        if ((err as { name?: string })?.name === 'AbortError') return;
        setMdStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [entry, mode]);

  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) {
          setMenuOpen(false);
          return;
        }
        onClose();
      }
      if (e.key === 'ArrowLeft' && canPrev) onNavigate('prev');
      if (e.key === 'ArrowRight' && canNext) onNavigate('next');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, canPrev, canNext, menuOpen, onClose, onNavigate]);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100));
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(1);
    scrollContainerRef.current?.scrollTo({ left: 0 });
  }, []);

  if (!entry) return null;

  const fileUrl = buildEncodedFileUrl(entry.relativePath);
  const mdFileName = getEntryMarkdownFileName(entry);

  const handleDownloadPdf = async () => {
    setDownloadNotice(null);
    const result = await downloadSinglePdf(entry);
    if (result === 'missing') {
      setDownloadNotice('ফাইলটি এখনো public ফোল্ডারে আপলোড করা হয়নি।');
    }
  };

  const handleDownloadMarkdown = async () => {
    setDownloadNotice(null);
    const result = await downloadEntryMarkdown(entry, mdText);
    if (result === 'missing') {
      setDownloadNotice('এই প্রশ্নটির মার্কডাউন (.md) ফাইল পাওয়া যায়নি।');
    }
  };

  const handleCopyMarkdown = async () => {
    if (!mdText) return;
    try {
      await navigator.clipboard.writeText(mdText);
      setMdCopied(true);
      window.setTimeout(() => setMdCopied(false), 1800);
    } catch {
      setDownloadNotice('কপি করা যায়নি, ডাউনলোড বাটন ব্যবহার করুন।');
    }
  };

  const pageNumbers = numPages > 0 ? Array.from({ length: numPages }, (_, i) => i + 1) : [];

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
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-2 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-95 sm:hidden"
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
                    ·{' '}
                    <span className="font-arabic text-sm" dir="rtl">
                      {entry.arabicName}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canOpenInMumtahin(entry.id) && (
              <MumtahinButton
                variant="header"
                busy={openingMumtahinEntryId === entry.id}
                onClick={() => onOpenInMumtahin(entry.id)}
                ariaLabel={`${entry.bookName} ${entry.year} মুমতাহিনে তৈরি করুন`}
              />
            )}
            <button
              type="button"
              onClick={mode === 'markdown' ? handleDownloadMarkdown : handleDownloadPdf}
              aria-label={mode === 'markdown' ? 'মার্কডাউন ডাউনলোড করুন' : 'PDF ডাউনলোড করুন'}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-2.5 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] active:scale-95 sm:px-3.5 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">{mode === 'markdown' ? 'ডাউনলোড (.md)' : 'ডাউনলোড'}</span>
              <span className="sm:hidden">{mode === 'markdown' ? '.md' : 'PDF'}</span>
            </button>

            <div ref={menuContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="আরও বিকল্প"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="nav-fade-in absolute right-0 top-[calc(100%+6px)] z-30 w-56 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-1 shadow-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleBookmark(entry.id);
                      setMenuOpen(false);
                    }}
                    className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] sm:text-sm"
                  >
                    <Bookmark
                      className={`h-4 w-4 shrink-0 ${
                        isBookmarked ? 'text-[var(--bronze)]' : 'text-[var(--ink-secondary)]'
                      }`}
                      fill={isBookmarked ? 'currentColor' : 'none'}
                    />
                    <span>{isBookmarked ? 'বুকমার্ক থেকে সরান' : 'বুকমার্কে সংরক্ষণ করুন'}</span>
                  </button>

                  {mode === 'pdf' ? (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          void handleDownloadMarkdown();
                        }}
                        className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] sm:text-sm"
                      >
                        <FileText className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                        <span>মার্কডাউন (.md) ডাউনলোড</span>
                      </button>
                      {status === 'ready' && (
                        <a
                          href={blobUrl || fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] sm:text-sm"
                        >
                          <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                          <span>নতুন ট্যাবে PDF খুলুন</span>
                        </a>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void handleDownloadPdf();
                      }}
                      className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] sm:text-sm"
                    >
                      <Download className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                      <span>PDF ডাউনলোড করুন</span>
                    </button>
                  )}
                </div>
              )}
            </div>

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

        {/* Mode Switcher + Contextual Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 px-3 py-1.5 text-xs text-[var(--ink-secondary)] sm:px-6">
          <div
            role="tablist"
            aria-label="প্রিভিউ ফরম্যাট"
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pdf'}
              onClick={() => setMode('pdf')}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                mode === 'pdf'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              <span>PDF</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'markdown'}
              onClick={() => setMode('markdown')}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                mode === 'markdown'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>টেক্সট (.md)</span>
            </button>
          </div>

          {mode === 'pdf' && status === 'ready' && numPages > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="hidden font-medium tabular-nums sm:inline">মোট {numPages} পৃষ্ঠা</span>
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="জুম কমান"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomReset}
                aria-label="জুম রিসেট"
                className="inline-flex h-7 min-w-[3rem] cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 font-mono text-[11px] font-semibold text-[var(--ink)] tabular-nums"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="জুম বাড়ান"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {zoom !== 1 && (
                <button
                  type="button"
                  onClick={handleZoomReset}
                  aria-label="ফিট উইডথ"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {mode === 'markdown' && mdStatus === 'ready' && mdText && (
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {mdCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="text-[var(--accent)]">কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>কপি করুন</span>
                </>
              )}
            </button>
          )}
        </div>

        {downloadNotice && (
          <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-6 py-2 text-xs text-[var(--danger)]">
            {downloadNotice}
          </div>
        )}

        {/* Scrollable Viewer Body */}
        <div
          ref={scrollContainerRef}
          className="relative flex-1 overflow-auto bg-[var(--surface-subtle)]"
        >
          {mode === 'pdf' ? (
            <>
              {status === 'loading' && (
                <div className="flex h-full flex-col items-center justify-center gap-2.5 px-4 text-sm text-[var(--ink-muted)]">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
                  <span>প্রশ্নপত্র লোড হচ্ছে...</span>
                </div>
              )}

              {status === 'ready' && pdfDoc && (
                <div className="flex min-w-fit flex-col gap-3 px-2 py-3 sm:gap-4 sm:px-6 sm:py-5">
                  {pageNumbers.map((pageNumber) => (
                    <PdfPageCanvas
                      key={`${entry.id}-${pageNumber}`}
                      pdfDoc={pdfDoc}
                      pageNumber={pageNumber}
                      containerWidth={containerWidth}
                      zoom={zoom}
                    />
                  ))}
                </div>
              )}

              {status === 'error' && (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  <AlertCircle className="h-10 w-10 text-[var(--bronze)]" />
                  <p className="max-w-sm text-sm text-[var(--ink-secondary)]">
                    {errorMsg || 'প্রশ্নপত্র দেখাতে সমস্যা হয়েছে।'}
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <Download className="h-4 w-4" />
                    <span>PDF ডাউনলোড করুন</span>
                  </button>
                </div>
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
            </>
          ) : (
            <>
              {mdStatus === 'loading' && (
                <div className="flex h-full flex-col items-center justify-center gap-2.5 px-4 text-sm text-[var(--ink-muted)]">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
                  <span>মার্কডাউন টেক্সট লোড হচ্ছে...</span>
                </div>
              )}

              {mdStatus === 'ready' && mdText && (
                <div className="px-3 py-4 sm:px-6 sm:py-6">
                  <div className="mx-auto mb-3 flex max-w-3xl items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--ink-secondary)]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]" />
                    <span>ব্যবহারের আগে মূল কপির (PDF) সাথে মিলিয়ে নিন।</span>
                  </div>
                  <MarkdownViewer markdown={mdText} />
                </div>
              )}

              {(mdStatus === 'missing' || mdStatus === 'error') && (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  <FileQuestion className="h-10 w-10 text-[var(--ink-muted)]" />
                  <p className="max-w-sm text-sm text-[var(--ink-secondary)]">
                    {mdStatus === 'missing'
                      ? 'এই প্রশ্নটির মার্কডাউন (.md) টেক্সট এখনো পাওয়া যায়নি।'
                      : 'মার্কডাউন টেক্সট লোড করতে সমস্যা হয়েছে।'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('pdf')}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <span>PDF প্রিভিউ দেখুন</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Prev / Next Navigation */}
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
            {mode === 'markdown' ? mdFileName : entry.fileName}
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
