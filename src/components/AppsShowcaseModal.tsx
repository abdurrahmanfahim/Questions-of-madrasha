import { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Phone, MessageCircle, Check } from 'lucide-react';
import { PROMOTED_APPS, type PromotedApp } from '../data/siteConfig';
import { AppLogoMark } from './AppBannerCarousel';
import { BottomSheet } from './BottomSheet';

interface AppsShowcaseModalProps {
  isOpen: boolean;
  initialAppId?: PromotedApp['id'] | null;
  onClose: () => void;
}

export function AppsShowcaseModal({
  isOpen,
  initialAppId = null,
  onClose,
}: AppsShowcaseModalProps) {
  const [activeAppId, setActiveAppId] = useState<string>(PROMOTED_APPS[0]?.id ?? '');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const scrollGuardUntilRef = useRef<number>(0);

  const performScrollToApp = (appId: string, behavior: ScrollBehavior) => {
    const container = scrollContainerRef.current;
    const target = cardRefs.current[appId];
    if (!container || !target) return false;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const desiredTop = container.scrollTop + (targetRect.top - containerRect.top) - 12;
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const clampedTop = Math.min(maxScroll, Math.max(0, desiredTop));

    scrollGuardUntilRef.current = performance.now() + (behavior === 'smooth' ? 750 : 120);
    container.scrollTo({ top: clampedTop, behavior });
    return true;
  };

  useEffect(() => {
    if (!isOpen) return;
    const targetId =
      initialAppId && PROMOTED_APPS.some((a) => a.id === initialAppId)
        ? initialAppId
        : PROMOTED_APPS[0]?.id ?? '';
    setActiveAppId(targetId);

    const isFirstApp = targetId === PROMOTED_APPS[0]?.id;
    let raf1 = 0;
    let raf2 = 0;
    let retryTimer = 0;

    const runScroll = () => {
      const container = scrollContainerRef.current;
      if (!container) return false;
      if (isFirstApp) {
        scrollGuardUntilRef.current = performance.now() + 120;
        container.scrollTo({ top: 0, behavior: 'auto' });
        return true;
      }
      return performScrollToApp(targetId, 'smooth');
    };

    // Wait for BottomSheet DOM & layout to settle before scrolling to the selected app card
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const ok = runScroll();
        if (!ok) {
          retryTimer = window.setTimeout(runScroll, 80);
        }
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [isOpen, initialAppId]);

  const handleScroll = () => {
    if (performance.now() < scrollGuardUntilRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const containerTop = container.getBoundingClientRect().top + 56;
    let currentId = PROMOTED_APPS[0]?.id ?? '';

    for (const app of PROMOTED_APPS) {
      const el = cardRefs.current[app.id];
      if (!el) continue;
      if (el.getBoundingClientRect().top <= containerTop) {
        currentId = app.id;
      }
    }

    if (currentId && currentId !== activeAppId) {
      setActiveAppId(currentId);
    }
  };

  const scrollToApp = (appId: string) => {
    setActiveAppId(appId);
    performScrollToApp(appId, 'smooth');
  };

  const headerContent = (
    <>
      <div className="flex items-center justify-between gap-3 px-4 pb-2.5 pt-1 sm:px-6 sm:pt-4">
        <div className="min-w-0">
          <h2
            id="apps-showcase-title"
            className="truncate text-base font-bold text-[var(--ink)] sm:text-lg"
          >
            আমাদের অন্যান্য অ্যাপ
          </h2>
          <p className="truncate text-xs text-[var(--ink-muted)]">
            শিক্ষক ও শিক্ষার্থীদের জন্য ৪টি প্রয়োজনীয় ওয়েব অ্যাপ
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Underline Quick-Navigation Tabs */}
      <nav
        aria-label="অ্যাপ নেভিগেশন"
        className="border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-6"
      >
        <div className="grid grid-cols-4 gap-1">
          {PROMOTED_APPS.map((app) => {
            const active = activeAppId === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => scrollToApp(app.id)}
                aria-current={active ? 'true' : undefined}
                className={`flex min-h-[48px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 border-b-2 px-1 py-1.5 text-[11px] font-semibold leading-none transition-colors active:scale-95 sm:flex-row sm:gap-1.5 sm:text-xs ${
                  active
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <AppLogoMark app={app} size="xs" />
                <span className="max-w-full truncate">{app.name}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="apps-showcase-title"
      zIndexClass="z-[60]"
      maxWidthClass="max-w-3xl"
      maxHeightClass="max-h-[90dvh]"
      header={headerContent}
      scrollRef={scrollContainerRef}
      onBodyScroll={handleScroll}
    >
      <div className="space-y-4 pb-2">
        {PROMOTED_APPS.map((app) => (
          <article
            key={app.id}
            ref={(el) => {
              cardRefs.current[app.id] = el;
            }}
            id={`app-card-${app.id}`}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <div
              className="flex items-center gap-3 p-4"
              style={{
                background: `linear-gradient(120deg, color-mix(in srgb, ${app.color} 20%, var(--surface)), color-mix(in srgb, ${app.color} 5%, var(--surface)))`,
              }}
            >
              <AppLogoMark app={app} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">{app.name}</p>
                <h3 className="text-base font-bold leading-snug text-[var(--ink)] sm:text-lg">
                  {app.headline}
                </h3>
              </div>
            </div>

            <div className="space-y-3 p-4">
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">{app.tagline}</p>

              <ul className="space-y-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {app.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0"
                      style={{ color: `color-mix(in srgb, ${app.color} 70%, var(--ink))` }}
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-xs leading-relaxed">
                <p className="font-semibold text-[var(--ink)]">মূল্য: {app.priceLabel}</p>
                {app.accessNote && <p className="text-[var(--ink-muted)]">{app.accessNote}</p>}
              </div>

              <div className="flex gap-2">
                <a
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 active:scale-95"
                  style={{ backgroundColor: app.color }}
                >
                  <span>অ্যাপ খুলুন</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                {app.contactPhone && (
                  <>
                    <a
                      href={app.contactPhone.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="হোয়াটসঅ্যাপে যোগাযোগ"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                    <a
                      href={app.contactPhone.telHref}
                      aria-label={`ফোন করুন ${app.contactPhone.display}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  </>
                )}
              </div>
              <p className="text-center text-[11px] text-[var(--ink-muted)]">{app.domainLabel}</p>
            </div>
          </article>
        ))}
      </div>
    </BottomSheet>
  );
}
