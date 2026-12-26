import { Folder, Library, Download, Info, FilePlus2 } from 'lucide-react';
import { ENABLE_MUMTAHIN_QUESTION_BANK } from '../utils/mumtahinQuestionBank';

export type AppTab = 'home' | 'all' | 'bank' | 'downloads' | 'about';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Folder }[] = [
  { id: 'home', label: 'হোম', icon: Folder },
  { id: 'all', label: 'সব প্রশ্ন', icon: Library },
  ...(ENABLE_MUMTAHIN_QUESTION_BANK
    ? [{ id: 'bank' as const, label: 'প্রশ্ন ব্যাংক', icon: FilePlus2 }]
    : []),
  { id: 'downloads', label: 'ডাউনলোড', icon: Download },
  { id: 'about', label: 'পরিচিতি', icon: Info },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="প্রধান অ্যাপ নেভিগেশন"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--canvas)]/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md"
    >
      <div className="mx-auto grid h-14 max-w-xl auto-cols-fr grid-flow-col items-stretch px-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[44px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 transition-colors active:scale-95 ${
                active
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-3 top-0 h-[2px] rounded-b-full transition-opacity duration-150 ${
                  active ? 'bg-[var(--accent)] opacity-100' : 'opacity-0'
                }`}
              />
              <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.3 : 1.75} />
              <span
                className={`whitespace-nowrap text-[11px] leading-none ${
                  active ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
