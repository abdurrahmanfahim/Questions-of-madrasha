import { useEffect, useState } from 'react';
import { Download, Smartphone, Share, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const DISMISS_STORAGE_KEY = 'makhzanul-install-dismissed-at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function wasRecentlyDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function recordDismissal(): void {
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

interface PWAInstallButtonProps {
  variant?: 'card' | 'header';
}

export function PWAInstallButton({ variant = 'card' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (variant === 'header') {
    if (isInstalled || (!isInstallable && !isIOS)) return null;
    return (
      <>
        <button
          type="button"
          onClick={() => (isInstallable ? void install() : setShowGuide(true))}
          aria-label="অ্যাপ ইনস্টল করুন"
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] transition-all hover:bg-[var(--accent-hover)] active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">ইনস্টল</span>
        </button>

        {showGuide && <IOSInstallModal onClose={() => setShowGuide(false)} isIOS={isIOS} />}
      </>
    );
  }

  // Card variant inside About tab
  if (isInstalled) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-sm text-[var(--accent)]">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>অ্যাপটি আপনার ডিভাইসে ইনস্টল করা আছে।</span>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Smartphone className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[var(--ink)]">অ্যাপ হিসেবে ইনস্টল করুন</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              মোবাইল বা কম্পিউটারের হোম স্ক্রিনে রেখে দ্রুত ব্যবহার করুন।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => (isInstallable ? void install() : setShowGuide(true))}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-contrast)] transition-all hover:bg-[var(--accent-hover)] active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isInstallable ? 'ইনস্টল করুন' : 'ইনস্টল করার নিয়ম'}</span>
        </button>
      </div>

      {showGuide && <IOSInstallModal onClose={() => setShowGuide(false)} isIOS={isIOS} />}
    </>
  );
}

interface InstallPromptBannerProps {
  /** Suppress the banner when modals, selection bars, or drawers are open */
  suppressed?: boolean;
}

export function InstallPromptBanner({ suppressed = false }: InstallPromptBannerProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(wasRecentlyDismissed);
  const [ready, setReady] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const eligible = !isInstalled && !dismissed && (isInstallable || isIOS);

  useEffect(() => {
    if (!eligible) {
      setReady(false);
      return;
    }
    const timer = window.setTimeout(() => setReady(true), 1800);
    return () => window.clearTimeout(timer);
  }, [eligible]);

  const handleDismiss = () => {
    recordDismissal();
    setDismissed(true);
  };

  const handlePrimaryAction = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'dismissed') {
        recordDismissal();
        setDismissed(true);
      }
    } else if (isIOS) {
      setShowGuide(true);
    }
  };

  if (showGuide) {
    return (
      <IOSInstallModal
        isIOS={isIOS}
        onClose={() => {
          setShowGuide(false);
          recordDismissal();
          setDismissed(true);
        }}
      />
    );
  }

  if (!eligible || !ready || suppressed) return null;

  return (
    <div
      role="region"
      aria-label="অ্যাপ ইনস্টল প্রস্তাব"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-3"
    >
      <div className="sheet-slide-up pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/95 p-3 shadow-xl backdrop-blur-md">
        <img
          src="/pwa-192x192.png"
          alt=""
          className="h-11 w-11 shrink-0 rounded-xl object-contain"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight text-[var(--ink)]">
            মাখযানুল অ্যাপ ইনস্টল করুন
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
            {isInstallable
              ? 'হোম স্ক্রিন থেকে দ্রুত ও অফলাইনে ব্যবহার করুন'
              : 'Safari Share থেকে হোম স্ক্রিনে যোগ করুন'}
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrimaryAction}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-contrast)] transition-all hover:bg-[var(--accent-hover)] active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isInstallable ? 'ইনস্টল' : 'নিয়ম'}</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="পরে দেখাবেন"
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function IOSInstallModal({ onClose, isIOS = true }: { onClose: () => void; isIOS?: boolean }) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-slide-up w-full max-w-sm rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-xl sm:pb-6">
        <div className="mb-3 flex justify-center sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 id="pwa-guide-title" className="text-base font-bold text-[var(--ink)]">
            অ্যাপ ইনস্টল করার নিয়ম
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-secondary)] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <li className="flex items-start gap-2">
              <span className="font-semibold text-[var(--ink)]">১.</span>
              <span>
                Safari ব্রাউজারের নিচে{' '}
                <strong className="inline-flex items-center gap-1 text-[var(--ink)]">
                  <Share className="h-3.5 w-3.5" /> Share
                </strong>{' '}
                বাটনে ট্যাপ করুন।
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-[var(--ink)]">২.</span>
              <span>
                নিচে স্ক্রল করে <strong className="text-[var(--ink)]">Add to Home Screen</strong> নির্বাচন করুন।
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-[var(--ink)]">৩.</span>
              <span>
                উপরে <strong className="text-[var(--ink)]">Add</strong> বাটনে চাপুন।
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <li className="flex items-start gap-2">
              <span className="font-semibold text-[var(--ink)]">১.</span>
              <span>ব্রাউজারের উপরের ডানদিকের মেনু (⋮) অথবা অ্যাড্রেস বারের ইনস্টল আইকনে ক্লিক করুন।</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-[var(--ink)]">২.</span>
              <span>
                <strong className="text-[var(--ink)]">Install app</strong> অথবা{' '}
                <strong className="text-[var(--ink)]">Add to Home screen</strong> বেছে নিন।
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] active:scale-[0.99]"
        >
          ঠিক আছে
        </button>
      </div>
    </div>
  );
}
