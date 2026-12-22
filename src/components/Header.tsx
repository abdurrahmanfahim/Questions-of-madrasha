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

  // Mode 1: Active Search Top Bar (native expandable mobile search)
  if (searchOpen) {
    return (
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-2 sm:px-6">
          <button
            type="button"
            onClick={onCloseSearch}
            aria-label="সার্চ বন্ধ করুন"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-secondary)] transition-all hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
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
              className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--canvas)] pl-4 pr-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none transition-colors focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  inputRef.current?.focus();
                }}
                aria-label="লেখা মুছুন"
                className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>
    );
  }

  // Mode 2: Nested Folder / Detail Top Bar (native ← Back + Title + contextual actions)
  if (showBack && title) {
    return (
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-2 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="আগের পর্দায় ফিরুন"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] transition-all hover:bg-[var(--surface-subtle)] active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold leading-tight text-[var(--ink)] sm:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-[11px] leading-tight text-[var(--ink-muted)] tabular-nums">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onFolderZip && (
              <button
                type="button"
                onClick={onFolderZip}
                aria-label={folderZipLabel || 'ZIP ডাউনলোড'}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] transition-all hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] active:scale-95"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">{folderZipLabel || 'ZIP'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="অনুসন্ধান করুন"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-secondary)] transition-all hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
            >
              <Search className="h-[19px] w-[19px]" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Mode 3: Root Tab Top Bar (Home logo or current tab title + search + install + theme)
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--canvas)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2.5 px-3 sm:gap-5 sm:px-6">
        {title ? (
          <h1 className="truncate text-lg font-bold text-[var(--ink)] sm:text-xl">{title}</h1>
        ) : (
          <button
            type="button"
            onClick={onLogoClick}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap transition-opacity hover:opacity-85 active:scale-[0.98]"
            aria-label="মাখযানুল আসইলাহ হোম"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              className="h-7 w-7 shrink-0 rounded-lg object-contain sm:h-8 sm:w-8"
            />
            <span
              className="font-arabic text-xl font-bold tracking-tight text-[var(--accent)] sm:text-2xl"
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
          className="hidden h-9 max-w-md flex-1 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-left text-sm text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] sm:flex"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">কিতাব, জামাত বা সাল খুঁজুন...</span>
        </button>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="অনুসন্ধান করুন"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-secondary)] transition-all hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95 sm:hidden"
          >
            <Search className="h-5 w-5" />
          </button>
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-secondary)] transition-all hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
          >
            {isDark ? <Sun className="h-[19px] w-[19px]" /> : <Moon className="h-[19px] w-[19px]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
