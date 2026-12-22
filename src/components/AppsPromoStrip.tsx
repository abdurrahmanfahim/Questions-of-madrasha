import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PROMOTED_APPS, PROMO_STRIP_COPY, type PromotedApp } from '../data/siteConfig';

interface AppLogoMarkProps {
  app: PromotedApp;
  size?: 'xs' | 'sm' | 'md';
}

export function AppLogoMark({ app, size = 'sm' }: AppLogoMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(app.logoPath) && !imgFailed;

  const sizeClass =
    size === 'xs'
      ? 'h-6 w-6 rounded-md text-[11px]'
      : size === 'sm'
        ? 'h-8 w-8 rounded-lg text-xs'
        : 'h-12 w-12 rounded-xl text-base';

  if (showImage && app.logoPath) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${sizeClass} ${
          app.needsLightBackdrop
            ? 'border border-[var(--border)] bg-white p-0.5'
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

interface AppsPromoStripProps {
  onOpen: () => void;
  variant?: 'default' | 'compact';
  className?: string;
}

export function AppsPromoStrip({
  onOpen,
  variant = 'default',
  className = '',
}: AppsPromoStripProps) {
  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--canvas)] px-4 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-subtle)] sm:px-6 ${className}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex shrink-0 items-center gap-1">
            {PROMOTED_APPS.map((app) => (
              <AppLogoMark key={app.id} app={app} size="xs" />
            ))}
          </div>
          <span className="truncate text-[var(--ink-secondary)]">
            <strong className="font-semibold text-[var(--ink)]">{PROMO_STRIP_COPY.headline}</strong>
            <span className="hidden sm:inline"> — {PROMO_STRIP_COPY.shortHint}</span>
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold text-[var(--accent)]">
          <span>{PROMO_STRIP_COPY.cta}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)] ${className}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex shrink-0 items-center gap-1.5">
          {PROMOTED_APPS.map((app) => (
            <AppLogoMark key={app.id} app={app} size="sm" />
          ))}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--bronze)]">{PROMO_STRIP_COPY.label}</span>
            <span aria-hidden="true"> · </span>
            <span>{PROMO_STRIP_COPY.shortHint}</span>
          </p>
          <p className="truncate text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
            {PROMO_STRIP_COPY.headline}
          </p>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-xs font-semibold text-[var(--accent)]">
        <span>{PROMO_STRIP_COPY.cta}</span>
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}
