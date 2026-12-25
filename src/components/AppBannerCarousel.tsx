import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PROMOTED_APPS, type PromotedApp } from '../data/siteConfig';

const AUTO_SLIDE_MS = 4000;
const SWIPE_THRESHOLD_PX = 36;

interface AppLogoMarkProps {
  app: PromotedApp;
  size?: 'xs' | 'sm' | 'md' | 'banner';
}

export function AppLogoMark({ app, size = 'sm' }: AppLogoMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(app.logoPath) && !imgFailed;

  const sizeClass =
    size === 'xs'
      ? 'h-6 w-6 rounded-md text-[11px]'
      : size === 'sm'
        ? 'h-8 w-8 rounded-lg text-xs'
        : size === 'banner'
          ? 'h-11 w-11 rounded-xl text-base sm:h-12 sm:w-12'
          : 'h-11 w-11 rounded-lg text-base';

  if (showImage && app.logoPath) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${sizeClass} ${
          app.needsLightBackdrop
            ? 'border border-[var(--border)] bg-white p-1'
            : 'bg-transparent'
        }`}
      >
        <img
          src={app.logoPath}
          alt={`${app.name} লোগো`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-[var(--accent)] font-bold text-[var(--accent-contrast)] ${sizeClass}`}
      aria-hidden="true"
    >
      {app.monogram}
    </span>
  );
}

/**
 * Splits any array into chunks of `size` (default 8) so in-feed banners can
 * sit cleanly across both single-column lists and multi-column grids.
 */
export function chunkItems<T>(items: T[], size = 8): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Show an alternating 1080×170 banner after every chunk of 8 items,
 * and also show 1 banner at the end if a list has fewer than 8 items.
 * When a list has >8 items and isn't an exact multiple of 8, skip the
 * extra tail banner so it appears strictly every 8 items without clutter.
 */
export function shouldShowBannerAfterChunk(
  chunkIndex: number,
  chunkLength: number,
  totalItems: number,
  chunkSize = 8
): boolean {
  if (totalItems <= 0) return false;
  if (totalItems < chunkSize) return chunkIndex === 0;
  return chunkLength === chunkSize;
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface AppBannerCarouselProps {
  /** Zero-based banner slot on the page. Even slots start forward, odd slots reverse. */
  slotIndex?: number;
  onSelectApp: (appId: PromotedApp['id']) => void;
  className?: string;
}

export function AppBannerCarousel({
  slotIndex = 0,
  onSelectApp,
  className = '',
}: AppBannerCarouselProps) {
  const isReverse = slotIndex % 2 === 1;

  const slides = useMemo(() => {
    return isReverse ? [...PROMOTED_APPS].reverse() : PROMOTED_APPS;
  }, [isReverse]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(getPrefersReducedMotion);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const pointerStartRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const didSwipeRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const goTo = useCallback(
    (nextIndex: number) => {
      const len = slides.length;
      if (len === 0) return;
      setActiveIndex(((nextIndex % len) + len) % len);
    },
    [slides.length]
  );

  useEffect(() => {
    if (isPaused || reducedMotion || isDragging || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, isDragging, activeIndex, slides.length]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    didSwipeRef.current = false;
    setIsPaused(true);
    setDragOffsetPx(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!isDragging) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        // User is scrolling vertically; release horizontal gesture
        pointerStartRef.current = null;
        setDragOffsetPx(0);
        setIsPaused(false);
        return;
      }
      if (Math.abs(dx) > 8) {
        setIsDragging(true);
        didSwipeRef.current = true;
      }
    }

    if (Math.abs(dx) > 8) {
      setDragOffsetPx(dx);
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    pointerStartRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);
    setIsPaused(false);

    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      didSwipeRef.current = true;
      if (dx < 0) {
        goTo(activeIndex + 1);
      } else {
        goTo(activeIndex - 1);
      }
    }
  };

  const handleSlideClick = (appId: PromotedApp['id']) => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onSelectApp(appId);
  };

  const activeApp = slides[activeIndex] ?? slides[0];
  if (!activeApp) return null;

  return (
    <aside
      aria-label="শিক্ষামূলক ওয়েব অ্যাপ পরিচিতি"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={`w-full ${className}`}
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] select-none touch-pan-y"
      >
        <div
          className="flex min-h-[82px] w-full sm:aspect-[1080/170] sm:min-h-0"
          style={{
            transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            transition: isDragging
              ? 'none'
              : 'transform 460ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {slides.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => handleSlideClick(app.id)}
              className="group flex w-full shrink-0 cursor-pointer items-center justify-between gap-3 px-3.5 pb-4 pt-2.5 text-left transition-colors hover:bg-[var(--surface-subtle)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] sm:gap-4 sm:px-5 sm:pb-4 sm:pt-2.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                <AppLogoMark app={app} size="banner" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-[15px] font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-base">
                      {app.name}
                    </span>
                    <span className="hidden truncate text-[11px] font-medium text-[var(--bronze)] sm:inline">
                      {app.priceLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs leading-snug text-[var(--ink-muted)] sm:text-[13px]">
                    {app.shortFocus}
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition-colors group-hover:border-[var(--accent)] group-hover:bg-[var(--accent-soft)] sm:px-3.5 sm:py-2">
                <span>দেখুন</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>

        {/* Quiet indicator dots centered along the bottom edge */}
        <div
          role="tablist"
          aria-label="অ্যাপ স্লাইড সূচক"
          className="absolute inset-x-0 -bottom-1.5 flex items-center justify-center"
        >
          {slides.map((app, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={app.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${app.name} দেখুন`}
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(idx);
                }}
                className="inline-flex h-7 min-w-7 cursor-pointer items-center justify-center"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    active ? 'w-5 bg-[var(--accent)]' : 'w-1.5 bg-[var(--border-strong)]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
