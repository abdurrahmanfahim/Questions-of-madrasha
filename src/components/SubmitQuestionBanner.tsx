import { UploadCloud } from 'lucide-react';
import { ENTRIES } from '../data/catalog';
import { CONTRIBUTE_BANNER_COPY } from '../data/siteConfig';
import { toBn } from '../utils/bn';
import { ShareSubmitButton } from './ShareSubmitButton';

interface SubmitQuestionBannerProps {
  onOpen: () => void;
  className?: string;
}

// The collection is thin before this year, which is what the card asks for.
const OLD_BEFORE = 2022;
const OLD_COUNT = ENTRIES.filter((e) => Number(e.year) < OLD_BEFORE).length;

export function SubmitQuestionBanner({ onOpen, className = '' }: SubmitQuestionBannerProps) {
  return (
    <section
      aria-label="প্রশ্নপত্র জমা দিন"
      className={`rounded-xl border border-[var(--bronze)]/35 bg-[var(--bronze)]/10 px-3.5 py-3 ${className}`}
    >
      <p className="text-[15px] font-bold leading-snug text-[var(--ink)]">
        {CONTRIBUTE_BANNER_COPY.title}
      </p>
      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
        {toBn(ENTRIES.length)}টি প্রশ্নের মধ্যে {toBn(OLD_BEFORE)}-এর আগের আছে মাত্র{' '}
        {toBn(OLD_COUNT)}টি।
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onOpen()}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] active:scale-95"
        >
          <UploadCloud className="h-4 w-4" />
          <span>{CONTRIBUTE_BANNER_COPY.cta}</span>
        </button>
        <ShareSubmitButton />
      </div>
    </section>
  );
}
