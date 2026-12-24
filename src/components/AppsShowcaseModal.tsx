import { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Phone, MessageCircle } from 'lucide-react';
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
      <div className="divide-y divide-[var(--border)]">
        {PROMOTED_APPS.map((app, index) => (
          <article
            key={app.id}
            ref={(el) => {
              cardRefs.current[app.id] = el;
            }}
            id={`app-card-${app.id}`}
            className={index === 0 ? 'pb-6 pt-1' : 'py-6'}
          >
            <div className="flex items-start gap-3">
              <AppLogoMark app={app} size="md" />
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-[var(--ink)] sm:text-lg">
                  {app.name}
                  {app.name !== app.englishName && (
                    <span className="ml-1.5 text-xs font-normal text-[var(--ink-muted)]">
                      {app.englishName}
                    </span>
                  )}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[var(--bronze)]">
                  {app.priceLabel}
                </p>
                {app.accessNote && (
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {app.accessNote}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {app.tagline}
            </p>

            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
              {app.features.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--ink-muted)]"
                    aria-hidden="true"
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] active:scale-95"
              >
                <span>{app.domainLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              {app.contactPhone && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <a
                    href={app.contactPhone.telHref}
                    className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
                    title={`যোগাযোগ: ${app.contactPhone.display}`}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{app.contactPhone.display}</span>
                  </a>
                  <a
                    href={app.contactPhone.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap font-semibold text-[var(--accent)] transition-colors hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>হোয়াটসঅ্যাপ</span>
                  </a>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Summary Comparison Table (clean hairline rows) */}
      <div className="mt-4 border-t border-[var(--border-strong)] pt-5">
        <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">সংক্ষিপ্ত তুলনা</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
              <tr>
                <th className="whitespace-nowrap px-2 py-2.5 font-semibold">অ্যাপ</th>
                <th className="px-2 py-2.5 font-semibold">মূল ফোকাস</th>
                <th className="px-2 py-2.5 font-semibold">ব্যবহার / সুবিধা</th>
                <th className="px-2 py-2.5 font-semibold">মূল্য</th>
                <th className="whitespace-nowrap px-2 py-2.5 font-semibold">ঠিকানা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-[var(--ink-secondary)]">
              {PROMOTED_APPS.map((app) => (
                <tr key={app.id}>
                  <td className="whitespace-nowrap px-2 py-2.5 font-semibold text-[var(--ink)]">
                    {app.name}
                  </td>
                  <td className="px-2 py-2.5">{app.shortFocus}</td>
                  <td className="px-2 py-2.5">{app.accessNote}</td>
                  <td className="px-2 py-2.5">{app.priceLabel}</td>
                  <td className="whitespace-nowrap px-2 py-2.5">
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[var(--accent)] underline underline-offset-2"
                    >
                      {app.domainLabel}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </BottomSheet>
  );
}
