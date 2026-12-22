import { useEffect } from 'react';
import { X, ExternalLink, Phone, MessageCircle } from 'lucide-react';
import { DEVELOPER_PROFILE, PROMOTED_APPS } from '../data/siteConfig';
import { AppLogoMark } from './AppsPromoStrip';
import { GitHubIcon } from './GitHubIcon';

interface AppsShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AppsShowcaseModal({ isOpen, onClose }: AppsShowcaseModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apps-showcase-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-slide-up flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-xl">
        {/* Mobile sheet drag handle */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-base font-bold text-[var(--accent)] sm:h-14 sm:w-14 sm:text-lg"
              aria-hidden="true"
            >
              {DEVELOPER_PROFILE.monogram}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--bronze)]">সংস্কারক ও ওয়েব অ্যাপ নির্মাতা</p>
              <h2
                id="apps-showcase-title"
                className="truncate text-lg font-bold text-[var(--ink)] sm:text-xl"
              >
                {DEVELOPER_PROFILE.name}
              </h2>
              <p className="truncate text-xs text-[var(--ink-muted)] sm:text-sm">
                {DEVELOPER_PROFILE.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
            <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)]">
              {DEVELOPER_PROFILE.bio}
            </p>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <a
                href={DEVELOPER_PROFILE.licensePhone.telHref}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="tabular-nums">{DEVELOPER_PROFILE.licensePhone.display}</span>
              </a>
              <a
                href={DEVELOPER_PROFILE.licensePhone.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>হোয়াটসঅ্যাপ</span>
              </a>
              <a
                href={DEVELOPER_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                <span>GitHub</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* 4 Apps Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PROMOTED_APPS.map((app) => (
              <article
                key={app.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4 sm:p-5"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <AppLogoMark app={app} size="md" />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-[var(--ink)]">
                        {app.name}
                        {app.name !== app.englishName && (
                          <span className="ml-1.5 text-xs font-normal text-[var(--ink-muted)]">
                            {app.englishName}
                          </span>
                        )}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--bronze)]">
                        {app.type} · {app.priceLabel}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {app.tagline}
                  </p>

                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {app.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <a
                    href={app.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>{app.domainLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {app.contactPhone && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <a
                        href={app.contactPhone.telHref}
                        className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        title={`যোগাযোগ: ${app.contactPhone.display}`}
                      >
                        <Phone className="h-3 w-3" />
                        <span className="tabular-nums">{app.contactPhone.display}</span>
                      </a>
                      <a
                        href={app.contactPhone.whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md bg-[var(--accent-soft)] px-2.5 font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                      >
                        <MessageCircle className="h-3 w-3" />
                        <span>হোয়াটসঅ্যাপ</span>
                      </a>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Summary Comparison Table */}
          <div className="mt-6">
            <h3 className="mb-2.5 text-sm font-bold text-[var(--ink)]">সংক্ষিপ্ত তুলনা</h3>
            <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--canvas)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
                  <tr>
                    <th className="whitespace-nowrap px-3.5 py-2.5 font-semibold">অ্যাপ</th>
                    <th className="whitespace-nowrap px-3.5 py-2.5 font-semibold">ধরন</th>
                    <th className="px-3.5 py-2.5 font-semibold">মূল ফোকাস</th>
                    <th className="px-3.5 py-2.5 font-semibold">মূল্য</th>
                    <th className="whitespace-nowrap px-3.5 py-2.5 font-semibold">ঠিকানা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[var(--ink-secondary)]">
                  {PROMOTED_APPS.map((app) => (
                    <tr key={app.id}>
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-[var(--ink)]">
                        {app.name}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">{app.type}</td>
                      <td className="px-3.5 py-2.5">{app.shortFocus}</td>
                      <td className="px-3.5 py-2.5">{app.priceLabel}</td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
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
        </div>
      </div>
    </div>
  );
}
