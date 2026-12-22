import { useState } from 'react';
import { Download, Smartphone, Share, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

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
          onClick={() => (isInstallable ? install() : setShowGuide(true))}
          aria-label="অ্যাপ ইনস্টল করুন"
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-2.5 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] sm:px-3"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">ইনস্টল</span>
        </button>

        {showGuide && <IOSInstallModal onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  // Card variant inside About tab (always helpful & clear)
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
          onClick={() => (isInstallable ? install() : setShowGuide(true))}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isInstallable ? 'ইনস্টল করুন' : 'ইনস্টল করার নিয়ম'}</span>
        </button>
      </div>

      {showGuide && <IOSInstallModal onClose={() => setShowGuide(false)} isIOS={isIOS} />}
    </>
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
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <li className="flex items-start gap-2">
              <span className="font-semibold text-[var(--ink)]">১.</span>
              <span>
                Safari ব্রাউজারের নিচে <strong className="inline-flex items-center gap-1 text-[var(--ink)]"><Share className="h-3.5 w-3.5" /> Share</strong> বাটনে ট্যাপ করুন।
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
              <span>উপরে <strong className="text-[var(--ink)]">Add</strong> বাটনে চাপুন।</span>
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
          className="mt-5 inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
        >
          ঠিক আছে
        </button>
      </div>
    </div>
  );
}
