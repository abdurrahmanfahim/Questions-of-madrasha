import { Folder, Library, Download, Info } from 'lucide-react';

export type AppTab = 'home' | 'all' | 'downloads' | 'about';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Folder }[] = [
  { id: 'home', label: 'হোম', icon: Folder },
  { id: 'all', label: 'সব প্রশ্ন', icon: Library },
  { id: 'downloads', label: 'ডাউনলোড', icon: Download },
  { id: 'about', label: 'পরিচিতি', icon: Info },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="প্রধান অ্যাপ নেভিগেশন"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="mx-auto grid h-16 max-w-xl grid-cols-4 items-center px-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className="group flex h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl transition-transform active:scale-95"
            >
              <span
                className={`inline-flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'bg-transparent text-[var(--ink-muted)] group-hover:bg-[var(--surface-subtle)]/70 group-hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span
                className={`whitespace-nowrap text-[11px] leading-none transition-colors ${
                  active
                    ? 'font-bold text-[var(--accent)]'
                    : 'font-medium text-[var(--ink-muted)] group-hover:text-[var(--ink)]'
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
