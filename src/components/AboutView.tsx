import {
  ExternalLink,
  Phone,
  MessageCircle,
  Send,
  Smartphone,
  Globe,
} from 'lucide-react';
import {
  ACTIVE_JAMAT_COUNT,
  TOTAL_BOOKS_WITH_ENTRIES,
  ENTRIES,
  YEAR_RANGE_LABEL,
} from '../data/catalog';
import { AUTHOR_INFO, DEVELOPER_PROFILE, REPO_INFO } from '../data/siteConfig';
import { AppsPromoStrip } from './AppsPromoStrip';
import { GitHubIcon } from './GitHubIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';

interface AboutViewProps {
  onOpenAppsModal: () => void;
  onOpenSubmitModal: () => void;
}

const CONTACT_ICONS: Record<string, typeof Phone | typeof GitHubIcon> = {
  phone: Phone,
  whatsapp: MessageCircle,
  telegram: Send,
  imo: Smartphone,
  facebook: Globe,
  github: GitHubIcon,
};

export function AboutView({ onOpenAppsModal, onOpenSubmitModal }: AboutViewProps) {
  return (
    <section aria-labelledby="about-heading" className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Intro card */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center gap-4">
          <img
            src="/pwa-192x192.png"
            alt="মাখযানুল আসইলাহ লোগো"
            className="h-14 w-14 shrink-0 rounded-xl object-contain sm:h-16 sm:w-16"
          />
          <div className="min-w-0">
            <p
              className="font-arabic text-2xl font-bold text-[var(--bronze)]"
              dir="rtl"
              style={{ textAlign: 'left' }}
            >
              مخزن الأسئلة
            </p>
            <h1 id="about-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
              মাখযানুল আসইলাহ প্রশ্নভান্ডার
            </h1>
          </div>
        </div>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ ও আল-হাইআতুল উলয়ার বিগত বছরের প্রশ্নপত্রের
          গোছানো ও বিজ্ঞাপন-মুক্ত পাঠ-অভিজ্ঞতা। ফোল্ডার ধরে অথবা সার্চ/ফিল্টারের মাধ্যমে
          যেকোনো প্রশ্ন অ্যাপেই প্রিভিউ দেখা এবং আলাদা PDF বা একত্রে ZIP ডাউনলোড করা যায়।
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border)] pt-4 text-sm text-[var(--ink-muted)] tabular-nums">
          <span>
            <strong className="font-semibold text-[var(--ink)]">{ACTIVE_JAMAT_COUNT}টি</strong> জামাত
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[var(--ink)]">{TOTAL_BOOKS_WITH_ENTRIES}টি</strong> কিতাব
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[var(--ink)]">{ENTRIES.length}টি</strong> প্রশ্ন
          </span>
          <span aria-hidden="true">·</span>
          <span>{YEAR_RANGE_LABEL}</span>
        </div>
      </div>

      {/* Original Author Credits */}
      <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-xs font-semibold text-[var(--bronze)]">মূল সংকলন</p>
        <h2 className="mt-1 text-xl font-bold text-[var(--ink)]">{AUTHOR_INFO.name}</h2>
        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
          {AUTHOR_INFO.role} · {AUTHOR_INFO.institution}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[var(--ink-secondary)]">
          {AUTHOR_INFO.contacts.map((contact) => {
            const Icon = CONTACT_ICONS[contact.id] || ExternalLink;
            return (
              <a
                key={contact.id}
                href={contact.href}
                target={contact.external ? '_blank' : undefined}
                rel={contact.external ? 'noopener noreferrer' : undefined}
                className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap border-b border-transparent pb-0.5 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Icon className="h-4 w-4" />
                <span>{contact.label}</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Redesign Developer & Promoted Apps Strip */}
      <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-xs font-semibold text-[var(--bronze)]">সংস্কার ও আধুনিকায়ন</p>
        <h2 className="mt-1 text-lg font-bold text-[var(--ink)]">{DEVELOPER_PROFILE.name}</h2>
        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">{DEVELOPER_PROFILE.role}</p>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--ink-muted)]">
          {DEVELOPER_PROFILE.bio}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <a
            href={DEVELOPER_PROFILE.licensePhone.telHref}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Phone className="h-3.5 w-3.5" />
            <span className="tabular-nums">{DEVELOPER_PROFILE.licensePhone.display}</span>
          </a>
          <a
            href={DEVELOPER_PROFILE.licensePhone.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>হোয়াটসঅ্যাপ</span>
          </a>
          <a
            href={REPO_INFO.upstreamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <GitHubIcon className="h-3.5 w-3.5" />
            <span>GitHub</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      <div className="mt-4">
        <PWAInstallButton variant="card" />
      </div>

      <div className="mt-4">
        <SubmitQuestionBanner onOpen={onOpenSubmitModal} />
      </div>

      <AppsPromoStrip onOpen={onOpenAppsModal} className="mt-4" />

      <p className="mt-6 text-center text-xs text-[var(--ink-muted)]">
        সকল PDF স্থানীয় public ফোল্ডার থেকে পরিবেশিত · কোনো Google Drive লিংক নেই
      </p>
    </section>
  );
}
