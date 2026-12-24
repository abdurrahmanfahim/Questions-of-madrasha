import { ArrowRight } from 'lucide-react';
import { CONTRIBUTE_BANNER_COPY } from '../data/siteConfig';

interface SubmitQuestionBannerProps {
  onOpen: () => void;
  className?: string;
}

export function SubmitQuestionBanner({ onOpen, className = '' }: SubmitQuestionBannerProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4 sm:pt-5 ${className}`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[var(--ink)]">
          {CONTRIBUTE_BANNER_COPY.title}
        </p>
        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
          {CONTRIBUTE_BANNER_COPY.subtitle}
        </p>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] active:scale-95 sm:min-h-[40px] sm:text-sm"
      >
        <span>{CONTRIBUTE_BANNER_COPY.cta}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
