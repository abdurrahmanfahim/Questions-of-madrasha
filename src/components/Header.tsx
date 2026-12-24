import { useEffect, useRef } from 'react';
import { Moon, Sun, Search, X, ArrowLeft, Download } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  title?: string | null;
  subtitle?: string | null;
  showBack?: boolean;
  onBack?: () => void;
  folderZipLabel?: string | null;
  onFolderZip?: (() => void) | null;
  searchOpen: boolean;
  searchQuery: string;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  onSearchChange: (value: string) => void;
  onLogoClick: () => void;
}

export function Header({
  isDark,
  onToggleTheme,
  title,
  subtitle,
  showBack = false,
  onBack,
  folderZipLabel,
  onFolderZip,
  searchOpen,
  searchQuery,
  onOpenSearch,
  onCloseSearch,
  onSearchChange,
  onLogoClick,
}: HeaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    }
  }, [searchOpen]);

  // Mode 1: Active Search Top Bar (uniform archival canvas, compact height)
  if (searchOpen) {
    return (
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--canvas)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center gap-1.5 px-2 sm:h-14 sm:px-6">
          <button
            type="button"
            onClick={onCloseSearch}
            aria-label="সার্চ বন্ধ করুন"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="relative min-w-0 flex-1">
            <input
              ref={inputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="কিতাব, আরবি নাম, জামাত বা সাল খুঁজুন..."
              aria-label="প্রশ্নপত্র অনুসন্ধান করুন"
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-3.5 pr-11 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none transition-colors focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  inputRef.current?.focus();
                }}
                aria-label="লেখা মুছুন"
                className="absolute right-0.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>
    );
  }

  // Mode 2: Nested Folder / Detail Top Bar
  if (showBack && title) {
    return (
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--canvas)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-2 px-1.5 sm:h-14 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-0.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="আগের পর্দায় ফিরুন"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 py-0.5">
              <h1 className="truncate text-[15px] font-bold leading-snug text-[var(--ink)] sm:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-[11px] leading-tight text-[var(--ink-muted)] tabular-nums">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {onFolderZip && (
              <button
                type="button"
                onClick={onFolderZip}
                aria-label={folderZipLabel || 'ZIP ডাউনলোড'}
                className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] active:scale-95 sm:h-10 sm:px-3"
              >
                <Download className="h-[18px] w-[18px]" />
                <span className="hidden sm:inline">{folderZipLabel || 'ZIP'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="অনুসন্ধান করুন"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95 sm:h-10 sm:w-10"
            >
              <Search className="h-[19px] w-[19px]" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Mode 3: Root Tab Top Bar (uniform background, crisp single-line wordmark)
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--canvas)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-3 px-3 sm:h-14 sm:gap-6 sm:px-6">
        {title ? (
          <h1 className="truncate text-[17px] font-bold text-[var(--ink)] sm:text-xl">{title}</h1>
        ) : (
          <button
            type="button"
            onClick={onLogoClick}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap py-0.5 transition-opacity hover:opacity-80 active:scale-[0.98]"
            aria-label="মাখযানুল আসইলাহ হোম"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              className="h-7 w-7 shrink-0 rounded-md object-contain"
            />
            <span
              className="font-arabic py-0.5 text-[1.35rem] font-bold leading-normal text-[var(--accent)] sm:text-[1.5rem]"
              dir="rtl"
            >
              مخزن الأسئلة
            </span>
          </button>
        )}

        {/* Desktop inline search bar trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden h-9 max-w-sm flex-1 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-left text-sm text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] sm:flex"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">কিতাব, জামাত বা সাল খুঁজুন...</span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="অনুসন্ধান করুন"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95 sm:hidden"
          >
            <Search className="h-[19px] w-[19px]" />
          </button>
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95 sm:h-10 sm:w-10"
          >
            {isDark ? <Sun className="h-[19px] w-[19px]" /> : <Moon className="h-[19px] w-[19px]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
