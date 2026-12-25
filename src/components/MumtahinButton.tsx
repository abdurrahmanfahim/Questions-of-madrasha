import { Loader2 } from 'lucide-react';
import { MUMTAHIN_LOGO_PATH } from '../utils/mumtahinHandoff';

interface MumtahinButtonProps {
  onClick: () => void;
  busy?: boolean;
  variant?: 'icon' | 'header' | 'bar';
  ariaLabel?: string;
  sizeClass?: string;
}

export function MumtahinButton({
  onClick,
  busy = false,
  variant = 'icon',
  ariaLabel = 'মুমতাহিনে প্রশ্ন তৈরি করুন',
  sizeClass = 'h-8 w-8',
}: MumtahinButtonProps) {
  if (variant === 'bar') {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        aria-label={ariaLabel}
        className="inline-flex min-h-[56px] min-w-0 flex-[1.4] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg bg-[var(--accent)] px-1 text-[11px] font-semibold leading-tight text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] active:scale-95 disabled:opacity-60"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded bg-white p-0.5">
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532d]" />
          ) : (
            <img src={MUMTAHIN_LOGO_PATH} alt="" width={18} height={18} referrerPolicy="no-referrer" className="h-full w-full object-contain" />
          )}
        </span>
        <span>এই প্রশ্ন তৈরি করুন</span>
      </button>
    );
  }

  if (variant === 'header') {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        aria-label={ariaLabel}
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] active:scale-95 disabled:opacity-60 sm:px-3"
      >
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-white p-0.5 ring-1 ring-black/10">
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
          ) : (
            <img
              src={MUMTAHIN_LOGO_PATH}
              alt=""
              width={18}
              height={18}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
            />
          )}
        </span>
        <span className="hidden sm:inline">মুমতাহিনে তৈরি করুন</span>
        <span className="sm:hidden">মুমতাহিন</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      aria-label={ariaLabel}
      title="মুমতাহিনে তৈরি করুন"
      className={`inline-flex ${sizeClass} shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-white p-1 transition-all hover:border-[var(--accent)] hover:ring-1 hover:ring-[var(--accent)]/30 active:scale-95 disabled:opacity-60`}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532d]" />
      ) : (
        <img
          src={MUMTAHIN_LOGO_PATH}
          alt=""
          width={20}
          height={20}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      )}
    </button>
  );
}
