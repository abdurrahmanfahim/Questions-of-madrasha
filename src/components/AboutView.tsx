import { toBn } from '../utils/bn';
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
import { AUTHOR_INFO, DEVELOPER_PROFILE, REPO_INFO, type PromotedApp } from '../data/siteConfig';
import { AppBannerCarousel } from './AppBannerCarousel';
import { GitHubIcon } from './GitHubIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { SubmitQuestionBanner } from './SubmitQuestionBanner';

interface AboutViewProps {
  onOpenAppBanner: (appId: PromotedApp['id']) => void;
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

export function AboutView({ onOpenAppBanner, onOpenSubmitModal }: AboutViewProps) {
  return (
    <section aria-labelledby="about-heading" className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Intro block — open editorial header */}
      <div className="pb-7">
        <div className="flex items-center gap-4">
          <img
            src="/pwa-192x192.png"
            alt="মাখযানুল আসইলাহ লোগো"
            className="h-14 w-14 shrink-0 rounded-xl object-contain sm:h-16 sm:w-16"
          />
          <div className="min-w-0">
            <p
              className="font-arabic py-0.5 text-2xl font-bold leading-[1.6] text-[var(--bronze)]"
              dir="rtl"
            >
              <span className="block text-left">مخزن الأسئلة</span>
            </p>
            <h1 id="about-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
              মাখযানুল আসইলাহ প্রশ্নভান্ডার
            </h1>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ ও আল-হাইআতুল উলয়ার বিগত বছরের প্রশ্নপত্রের
          গোছানো ও বিজ্ঞাপন-মুক্ত পাঠ-অভিজ্ঞতা। ফোল্ডার ধরে অথবা সার্চ ও ফিল্টারের মাধ্যমে
          যেকোনো প্রশ্ন অ্যাপেই দেখা এবং আলাদা PDF, লিখিত প্রশ্ন (.txt) বা একত্রে ZIP ডাউনলোড করা যায়।
        </p>

        <p className="mt-4 text-sm text-[var(--ink-muted)] tabular-nums">
          <strong className="font-semibold text-[var(--ink)]">{toBn(ACTIVE_JAMAT_COUNT)}টি</strong> জামাত
          {' · '}
          <strong className="font-semibold text-[var(--ink)]">{toBn(TOTAL_BOOKS_WITH_ENTRIES)}টি</strong> কিতাব
          {' · '}
          <strong className="font-semibold text-[var(--ink)]">{toBn(ENTRIES.length)}টি</strong> প্রশ্ন
          {' · '}
          <span>{toBn(YEAR_RANGE_LABEL)}</span>
        </p>
      </div>

      {/* Original Author Credits */}
      <div className="border-t border-[var(--border)] py-6">
        <p className="text-xs font-semibold text-[var(--bronze)]">মূল সংকলন</p>
        <h2 className="mt-1 text-xl font-bold text-[var(--ink)]">{AUTHOR_INFO.name}</h2>
        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
          {AUTHOR_INFO.role} · {AUTHOR_INFO.institution}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--ink-secondary)]">
          {AUTHOR_INFO.contacts.map((contact) => {
            const Icon = CONTACT_ICONS[contact.id] || ExternalLink;
            return (
              <a
                key={contact.id}
                href={contact.href}
                target={contact.external ? '_blank' : undefined}
                rel={contact.external ? 'noopener noreferrer' : undefined}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap transition-colors hover:text-[var(--accent)]"
              >
                <Icon className="h-4 w-4" />
                <span>{contact.label}</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Redesign Developer */}
      <div className="border-t border-[var(--border)] py-6">
        <p className="text-xs font-semibold text-[var(--bronze)]">সংস্কার ও আধুনিকায়ন</p>
        <h2 className="mt-1 text-lg font-bold text-[var(--ink)]">{DEVELOPER_PROFILE.name}</h2>
        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">{DEVELOPER_PROFILE.role}</p>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
          {DEVELOPER_PROFILE.bio}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <a
            href={DEVELOPER_PROFILE.licensePhone.telHref}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            <Phone className="h-4 w-4" />
            <span className="tabular-nums">{DEVELOPER_PROFILE.licensePhone.display}</span>
          </a>
          <a
            href={DEVELOPER_PROFILE.licensePhone.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap font-semibold text-[var(--accent)] transition-colors hover:underline"
          >
            <MessageCircle className="h-4 w-4" />
            <span>হোয়াটসঅ্যাপ</span>
          </a>
          <a
            href={REPO_INFO.upstreamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            <GitHubIcon className="h-4 w-4" />
            <span>GitHub</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <PWAInstallButton variant="card" />

      <SubmitQuestionBanner onOpen={onOpenSubmitModal} className="mt-2 pb-4" />

      <AppBannerCarousel slotIndex={0} onSelectApp={onOpenAppBanner} className="mt-2" />

      <p className="mt-6 text-center text-xs text-[var(--ink-muted)]">
        সকল প্রশ্নপত্র বিনামূল্যে ও বিজ্ঞাপন-মুক্ত পড়ার জন্য সংরক্ষিত।
      </p>
    </section>
  );
}
