import { ArrowRight, UploadCloud } from 'lucide-react';
import { CONTRIBUTE_BANNER_COPY } from '../data/siteConfig';

interface SubmitQuestionBannerProps {
  onOpen: () => void;
  className?: string;
}

export function SubmitQuestionBanner({ onOpen, className = '' }: SubmitQuestionBannerProps) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)]/55 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)]"
          aria-hidden="true"
        >
          <UploadCloud className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold leading-snug text-[var(--ink)]">
            {CONTRIBUTE_BANNER_COPY.title}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-[var(--ink-secondary)]">
            {CONTRIBUTE_BANNER_COPY.subtitle}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-contrast)] transition-all hover:bg-[var(--accent-hover)] active:scale-95 sm:h-9"
      >
        <span>{CONTRIBUTE_BANNER_COPY.cta}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
