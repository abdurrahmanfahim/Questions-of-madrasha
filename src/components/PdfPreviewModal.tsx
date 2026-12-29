import { blockInAppDownload } from '../utils/inApp';
import { toBn } from '../utils/bn';
import { entryPath } from '../utils/routes';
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
  Share2,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { buildEncodedFileUrl, type QuestionEntry } from '../data/catalog';
import { downloadSinglePdf } from '../utils/zipDownloader';
import {
  downloadEntryText,
  fetchEntryMarkdown,
  getEntryTextFileName,
  markdownToPlainText,
} from '../utils/markdownDownloader';
import { MarkdownViewer } from './MarkdownViewer';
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
  isSelected?: boolean;
  onToggleSelect?: (entryId: string) => void;
  onOpenInMumtahin: (entryId: string) => void;
  openingMumtahinEntryId: string | null;
}

type ViewerStatus = 'loading' | 'ready' | 'missing' | 'error';

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

function getTouchDistance(t1: Touch, t2: Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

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
          পৃষ্ঠা {toBn(pageNumber)} লোড করতে সমস্যা হয়েছে।
        </div>
      )}
    </div>
  );
}

const TEXT_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
const TEXT_SCALE_KEY = 'makhzanul-text-scale';

function readTextStep(): number {
  try {
    const saved = TEXT_SCALES.indexOf(Number(localStorage.getItem(TEXT_SCALE_KEY)));
    return saved >= 0 ? saved : 1;
  } catch {
    return 1;
  }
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
  isSelected = false,
  onToggleSelect,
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
  const [bookmarkToast, setBookmarkToast] = useState<string | null>(null);
  const [textStep, setTextStep] = useState<number>(readTextStep);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pdfPagesWrapperRef = useRef<HTMLDivElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const pinchStateRef = useRef<{
    startDist: number;
    startZoom: number;
    liveZoom: number;
    originX: number;
    originY: number;
    midClientX: number;
    midClientY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);
  const lastTapRef = useRef<number>(0);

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

  useEffect(() => {
    setBookmarkToast(null);
  }, [entry]);

  useEffect(() => {
    if (!bookmarkToast) return;
    const timer = window.setTimeout(() => setBookmarkToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [bookmarkToast]);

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
        setErrorMsg(
          navigator.onLine
            ? 'PDF ফাইলটি পড়া যায়নি। অনুগ্রহ করে ডাউনলোড বাটনে ট্যাপ করে দেখুন।'
            : 'ইন্টারনেট সংযোগ নেই, আর এই প্রশ্নটি অফলাইনে রাখা হয়নি।'
        );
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

  // Smooth two-finger pinch-to-zoom (and double-tap zoom) strictly for PDF question paper
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !entry || mode !== 'pdf' || status !== 'ready') return;

    const handleTouchStart = (e: TouchEvent) => {
      const wrapper = pdfPagesWrapperRef.current;
      if (!wrapper) return;

      if (e.touches.length === 2) {
        const [t1, t2] = [e.touches[0], e.touches[1]];
        const startDist = getTouchDistance(t1, t2);
        if (startDist < 8) return;

        const midClientX = (t1.clientX + t2.clientX) / 2;
        const midClientY = (t1.clientY + t2.clientY) / 2;
        const wrapperRect = wrapper.getBoundingClientRect();

        const originX = midClientX - wrapperRect.left;
        const originY = midClientY - wrapperRect.top;

        wrapper.style.transformOrigin = `${originX}px ${originY}px`;
        wrapper.style.willChange = 'transform';

        pinchStateRef.current = {
          startDist,
          startZoom: zoomRef.current,
          liveZoom: zoomRef.current,
          originX,
          originY,
          midClientX,
          midClientY,
          startScrollLeft: container.scrollLeft,
          startScrollTop: container.scrollTop,
        };
        lastTapRef.current = 0;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const pinch = pinchStateRef.current;
      const wrapper = pdfPagesWrapperRef.current;
      if (!pinch || !wrapper || e.touches.length !== 2) return;

      e.preventDefault();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const currentDist = getTouchDistance(t1, t2);
      if (currentDist < 8) return;

      const rawZoom = pinch.startZoom * (currentDist / pinch.startDist);
      const nextZoom = clampZoom(rawZoom);
      pinch.liveZoom = nextZoom;

      const ratio = nextZoom / pinch.startZoom;
      wrapper.style.transform = `translate3d(0, 0, 0) scale(${ratio})`;
    };

    const commitPinch = () => {
      const pinch = pinchStateRef.current;
      const wrapper = pdfPagesWrapperRef.current;
      if (!pinch) return;
      pinchStateRef.current = null;

      if (wrapper) {
        wrapper.style.transform = '';
        wrapper.style.transformOrigin = '';
        wrapper.style.willChange = '';
      }

      const finalZoom = Math.round(pinch.liveZoom * 100) / 100;
      const ratio = finalZoom / pinch.startZoom;
      if (Math.abs(finalZoom - pinch.startZoom) < 0.02) return;

      setZoom(finalZoom);
      window.requestAnimationFrame(() => {
        const nextLeft = pinch.startScrollLeft + pinch.originX * (ratio - 1);
        const nextTop = pinch.startScrollTop + pinch.originY * (ratio - 1);
        container.scrollTo({
          left: Math.max(0, nextLeft),
          top: Math.max(0, nextTop),
          behavior: 'auto',
        });
      });
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (pinchStateRef.current) {
        if (e.touches.length < 2) {
          commitPinch();
        }
        return;
      }

      // Single-finger double-tap toggles zoom (100% <-> 175%) strictly on the question paper
      if (e.touches.length === 0 && e.changedTouches.length === 1) {
        const now = performance.now();
        if (now - lastTapRef.current < 280) {
          lastTapRef.current = 0;
          const nextZoom = zoomRef.current > 1.1 ? 1 : 1.75;
          setZoom(nextZoom);
          if (nextZoom === 1) {
            container.scrollTo({ left: 0, behavior: 'smooth' });
          }
        } else {
          lastTapRef.current = now;
        }
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', commitPinch, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', commitPinch);
    };
  }, [entry, mode, status]);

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
  const txtFileName = getEntryTextFileName(entry);

  const handleDownloadPdf = async () => {
    if (blockInAppDownload()) return;
    setDownloadNotice(null);
    const result = await downloadSinglePdf(entry);
    if (result === 'missing') {
      setDownloadNotice('এই ফাইলটি এখনো যুক্ত করা হয়নি।');
    }
  };

  const handleDownloadText = async () => {
    if (blockInAppDownload()) return;
    setDownloadNotice(null);
    const result = await downloadEntryText(entry, markdownCache.get(entry.id) ?? null);
    if (result === 'missing') {
      setDownloadNotice('এই প্রশ্নটির লিখিত ফাইল (.txt) পাওয়া যায়নি।');
    }
  };

  const changeTextStep = (delta: number) => {
    const next = Math.min(TEXT_SCALES.length - 1, Math.max(0, textStep + delta));
    setTextStep(next);
    try {
      localStorage.setItem(TEXT_SCALE_KEY, String(TEXT_SCALES[next]));
    } catch {
      // storage may be unavailable
    }
  };

  const handleCopyText = async () => {
    if (!mdText) return;
    try {
      await navigator.clipboard.writeText(markdownToPlainText(mdText));
      setMdCopied(true);
      window.setTimeout(() => setMdCopied(false), 1800);
    } catch {
      setDownloadNotice('কপি করা যায়নি, ডাউনলোড বাটন ব্যবহার করুন।');
    }
  };

  const handleBookmark = () => {
    setBookmarkToast(isBookmarked ? 'বুকমার্ক থেকে সরানো হলো' : 'বুকমার্কে রাখা হলো');
    onToggleBookmark(entry.id);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}${entryPath(entry.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${entry.bookName} ${toBn(entry.year)}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setBookmarkToast('লিংক কপি হয়েছে');
      }
    } catch (err) {
      // Closing the share sheet is not an error.
      if ((err as Error).name !== 'AbortError') setBookmarkToast('লিংক শেয়ার করা যায়নি');
    }
  };

  const hasMumtahin = canOpenInMumtahin(entry.id);
  const hasMenu = Boolean(onToggleSelect) || (mode === 'pdf' && status === 'ready');
  const secondaryAction =
    'inline-flex cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-95';
  const barAction = `${secondaryAction} min-h-[56px] min-w-0 flex-1 flex-col gap-1 px-1 text-[11px] leading-tight`;
  const headerAction = `${secondaryAction} h-9 gap-1.5 whitespace-nowrap px-3 text-xs`;
  const arrowButton =
    'inline-flex h-11 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-35';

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
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--canvas)] px-2 py-2 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-0.5 sm:gap-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-95 sm:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 py-0.5">
              <h2
                id="pdf-preview-title"
                className="line-clamp-2 text-[15px] font-bold leading-snug text-[var(--ink)] sm:text-lg"
              >
                {entry.bookName} — {toBn(entry.year)}
              </h2>
              <p className="truncate text-xs leading-relaxed text-[var(--ink-muted)]">
                {entry.jamatName}
                {entry.arabicName ? (
                  <>
                    {' '}
                    ·{' '}
                    <span className="font-arabic text-[14px] leading-[1.7] text-[var(--ink-secondary)]" dir="rtl">
                      {entry.arabicName}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <div className="hidden items-center gap-1.5 sm:flex">
              <button type="button" onClick={handleDownloadPdf} className={headerAction}>
                <Download className="h-4 w-4" />
                <span>PDF ডাউনলোড</span>
              </button>
              <button type="button" onClick={handleDownloadText} className={headerAction}>
                <FileText className="h-4 w-4" />
                <span>টেক্সট ডাউনলোড</span>
              </button>
              {hasMumtahin && (
                <MumtahinButton
                  variant="header"
                  busy={openingMumtahinEntryId === entry.id}
                  onClick={() => onOpenInMumtahin(entry.id)}
                  ariaLabel={`${entry.bookName} ${toBn(entry.year)} মুমতাহিনে তৈরি করুন`}
                />
              )}
            </div>

            <button
              type="button"
              onClick={handleShare}
              aria-label="লিংক শেয়ার করুন"
              title="লিংক শেয়ার করুন"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] active:scale-95 sm:h-9 sm:w-9"
            >
              <Share2 className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'বুকমার্ক থেকে সরান' : 'বুকমার্কে রাখুন'}
              title={isBookmarked ? 'বুকমার্ক থেকে সরান' : 'বুকমার্কে রাখুন'}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] active:scale-95 sm:h-9 sm:w-9"
            >
              <Bookmark
                className={`h-5 w-5 ${isBookmarked ? 'text-[var(--bronze)]' : ''}`}
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
            </button>

            {hasMenu && (
            <div ref={menuContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="আরও বিকল্প"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="inline-flex h-11 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95 sm:h-9"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="nav-fade-in absolute right-0 top-[calc(100%+6px)] z-30 w-56 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-1 shadow-xl"
                >
                  {onToggleSelect && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onToggleSelect(entry.id);
                        setMenuOpen(false);
                      }}
                      className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] sm:text-sm"
                    >
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--ink-secondary)]'
                        }`}
                      />
                      <span>{isSelected ? 'ZIP তালিকা থেকে সরান' : 'ZIP তালিকায় যোগ করুন'}</span>
                    </button>
                  )}
                  {mode === 'pdf' && status === 'ready' && (
                    <a
                      href={blobUrl || fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] sm:text-sm"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                      <span>নতুন ট্যাবে PDF খুলুন</span>
                    </a>
                  )}
                </div>
              )}
            </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] sm:inline-flex"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode Switcher + Clean Flat Toolbar */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--canvas)] px-3 py-1.5 text-xs text-[var(--ink-secondary)] sm:px-6">
          <div
            role="tablist"
            aria-label="প্রিভিউ ফরম্যাট"
            className="inline-flex rounded-lg bg-[var(--surface-subtle)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pdf'}
              onClick={() => setMode('pdf')}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors sm:min-h-[30px] ${
                mode === 'pdf'
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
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
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors sm:min-h-[30px] ${
                mode === 'markdown'
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              <FileText className="hidden h-3.5 w-3.5 sm:block" />
              <span className="whitespace-nowrap">লিখিত প্রশ্ন</span>
            </button>
          </div>

          {mode === 'pdf' && status === 'ready' && numPages > 0 && (
            <div className="ml-auto hidden items-center gap-0.5 sm:flex">
              <span className="mr-2 hidden font-medium tabular-nums sm:inline">মোট {toBn(numPages)} পৃষ্ঠা</span>
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="জুম কমান"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:opacity-35 sm:h-8 sm:w-8"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleZoomReset}
                aria-label="জুম রিসেট"
                className="inline-flex h-10 min-w-[3.25rem] cursor-pointer items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-semibold text-[var(--ink)] tabular-nums hover:bg-[var(--surface-subtle)] sm:h-8"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="জুম বাড়ান"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:opacity-35 sm:h-8 sm:w-8"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              {zoom !== 1 && (
                <button
                  type="button"
                  onClick={handleZoomReset}
                  aria-label="ফিট উইডথ"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] sm:h-8 sm:w-8"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {mode === 'markdown' && mdStatus === 'ready' && mdText && (
            <div className="ml-auto flex items-center">
              {[-1, 1].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => changeTextStep(delta)}
                  disabled={delta < 0 ? textStep === 0 : textStep === TEXT_SCALES.length - 1}
                  aria-label={delta < 0 ? 'লেখা ছোট করুন' : 'লেখা বড় করুন'}
                  title={delta < 0 ? 'লেখা ছোট করুন' : 'লেখা বড় করুন'}
                  className="inline-flex h-10 w-9 cursor-pointer items-center justify-center rounded-lg text-sm font-bold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--accent)] disabled:cursor-default disabled:opacity-35 sm:h-8 sm:w-8"
                >
                  {delta < 0 ? 'অ−' : 'অ+'}
                </button>
              ))}
            <button
              type="button"
              onClick={handleCopyText}
              aria-label="লেখা কপি করুন"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--accent)] sm:min-h-[32px]"
            >
              {mdCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="hidden text-[var(--accent)] sm:inline">কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">কপি করুন</span>
                </>
              )}
            </button>
            </div>
          )}

          <div className="flex shrink-0 items-center sm:hidden">
            <button type="button" disabled={!canPrev} onClick={() => onNavigate('prev')} aria-label="আগের প্রশ্ন" className={arrowButton}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" disabled={!canNext} onClick={() => onNavigate('next')} aria-label="পরের প্রশ্ন" className={arrowButton}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {downloadNotice && (
          <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-6 py-2 text-xs text-[var(--danger)]">
            {downloadNotice}
          </div>
        )}

        {/* Scrollable Viewer Body */}
        <div
          ref={scrollContainerRef}
          className={`relative flex-1 overflow-auto bg-[var(--surface-subtle)] ${mode === 'pdf' ? 'touch-pan-x touch-pan-y' : ''}`}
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
                <div
                  ref={pdfPagesWrapperRef}
                  data-pinch-zoom-area="true"
                  className="flex min-w-fit flex-col gap-3 px-2 py-3 sm:gap-4 sm:px-6 sm:py-5"
                >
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
                  <FileQuestion className="mb-3 h-10 w-10 text-[var(--ink-muted)]" />
                  <h3 className="mb-1.5 text-base font-semibold text-[var(--ink)]">
                    এই PDF ফাইলটি এখনো যুক্ত করা হয়নি
                  </h3>
                  <p className="max-w-sm text-sm leading-relaxed text-[var(--ink-muted)]">
                    আপনি চাইলে উপরের ট্যাব থেকে এর লিখিত প্রশ্ন দেখে নিতে পারেন অথবা পরে আবার চেষ্টা করুন।
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('markdown')}
                    className="mt-5 inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <FileText className="h-4 w-4" />
                    <span>লিখিত প্রশ্ন দেখুন</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              {mdStatus === 'loading' && (
                <div className="flex h-full flex-col items-center justify-center gap-2.5 px-4 text-sm text-[var(--ink-muted)]">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
                  <span>লিখিত প্রশ্ন লোড হচ্ছে...</span>
                </div>
              )}

              {mdStatus === 'ready' && mdText && (
                <div className="px-3 py-4 sm:px-6 sm:py-6">
                  <div className="mx-auto mb-3 flex max-w-3xl items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--ink-secondary)]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]" />
                    <span>ব্যবহারের আগে মূল কপির (PDF) সাথে মিলিয়ে নিন।</span>
                  </div>
                  <div style={{ zoom: TEXT_SCALES[textStep] }}>
                    <MarkdownViewer markdown={mdText} />
                  </div>
                </div>
              )}

              {(mdStatus === 'missing' || mdStatus === 'error') && (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  <FileQuestion className="h-10 w-10 text-[var(--ink-muted)]" />
                  <p className="max-w-sm text-sm text-[var(--ink-secondary)]">
                    {mdStatus === 'missing'
                      ? 'এই প্রশ্নটির লিখিত সংস্করণ এখনো পাওয়া যায়নি।'
                      : 'লিখিত প্রশ্ন লোড করতে সমস্যা হয়েছে।'}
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

        {bookmarkToast && (
          <div role="status" className="pointer-events-none relative h-0">
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-[var(--surface)] shadow-lg">
              {bookmarkToast}
            </span>
          </div>
        )}

        {/* Mobile action bar: every main action is labelled and always visible */}
        <div className="flex items-stretch gap-2 border-t border-[var(--border)] bg-[var(--canvas)] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] sm:hidden">
          <button type="button" onClick={handleDownloadPdf} className={barAction}>
            <Download className="h-5 w-5" />
            <span>PDF ডাউনলোড</span>
          </button>
          <button type="button" onClick={handleDownloadText} className={barAction}>
            <FileText className="h-5 w-5" />
            <span>টেক্সট ডাউনলোড</span>
          </button>
          {hasMumtahin && (
            <MumtahinButton
              variant="bar"
              busy={openingMumtahinEntryId === entry.id}
              onClick={() => onOpenInMumtahin(entry.id)}
              ariaLabel={`${entry.bookName} ${toBn(entry.year)} মুমতাহিনে তৈরি করুন`}
            />
          )}
        </div>

        {/* Desktop footer: previous / next */}
        <div className="hidden sm:flex items-center justify-between border-t border-[var(--border)] bg-[var(--canvas)] px-3 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] text-xs text-[var(--ink-muted)] sm:px-6 sm:py-2">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => onNavigate('prev')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-2.5 font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[38px]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>আগের প্রশ্ন</span>
          </button>
          <span className="hidden truncate font-mono tabular-nums sm:inline">
            {mode === 'markdown' ? txtFileName : entry.fileName}
          </span>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => onNavigate('next')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-2.5 font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[38px]"
          >
            <span>পরের প্রশ্ন</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
