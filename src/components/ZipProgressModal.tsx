import { X, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { ZipProgressState } from '../utils/zipDownloader';

interface ZipProgressModalProps {
  state: ZipProgressState | null;
  onCancel: () => void;
  onClose: () => void;
}

export function ZipProgressModal({ state, onCancel, onClose }: ZipProgressModalProps) {
  if (!state) return null;

  const isActive = state.phase === 'fetching' || state.phase === 'compressing';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zip-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="zip-modal-title" className="text-lg font-semibold text-[var(--ink)]">
              {state.title}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">{state.currentName}</p>
          </div>
          {!isActive && (
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span className="tabular-nums">
            প্রক্রিয়াজাত: {state.processed} / {state.total} · যুক্ত হয়েছে: {state.added}
          </span>
          <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
            {state.percent}%
          </span>
        </div>

        <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${state.percent}%` }}
          />
        </div>

        {state.phase === 'done' && state.added > 0 && (
          <div className="mb-4 flex items-start gap-2.5 text-sm text-[var(--accent)]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              সফলভাবে {state.added}টি PDF ফাইল ZIP হিসেবে ডাউনলোড শুরু হয়েছে।
            </span>
          </div>
        )}

        {state.phase === 'done' && state.missing.length > 0 && (
          <div className="mb-4 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[var(--bronze)]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{state.missing.length}টি ফাইল এখনো public ফোল্ডারে পাওয়া যায়নি</span>
            </div>
            <p className="text-[var(--ink-muted)]">
              ফাইলগুলো রিপোজিটরির{' '}
              <code className="font-mono text-[var(--ink)]">public/মখযানুল আসইলাহ প্রশ্নভান্ডার/</code>{' '}
              ফোল্ডারে আপলোড করলেই ZIP-এ স্বয়ংক্রিয়ভাবে যুক্ত হবে।
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {isActive ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-[var(--border)] px-4 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              বাতিল করুন
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              ঠিক আছে
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
