import { toBn } from '../utils/bn';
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
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span className="tabular-nums">
            প্রক্রিয়াজাত: {toBn(state.processed)} / {toBn(state.total)} · যুক্ত হয়েছে: {toBn(state.added)}
          </span>
          <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
            {toBn(state.percent)}%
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
              সফলভাবে {toBn(state.added)}টি PDF ফাইল ZIP হিসেবে ডাউনলোড শুরু হয়েছে।
            </span>
          </div>
        )}

        {state.phase === 'done' && state.missing.length > 0 && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-[var(--surface-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bronze)]" />
            <span>
              {toBn(state.missing.length)}টি প্রশ্নপত্র এখনো যুক্ত না থাকায় এই ZIP-এ যোগ করা যায়নি।
            </span>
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
