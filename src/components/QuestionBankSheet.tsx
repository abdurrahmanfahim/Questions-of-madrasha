import { useState } from 'react';
import { ExternalLink, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { toBn } from '../utils/bn';
import {
  buildQuestionBankUrl,
  DEFAULT_YEAR_COUNT,
  missingNumbers,
  questionNumbers,
  yearsFor,
  type BankMode,
} from '../utils/mumtahinQuestionBank';
import { BottomSheet } from './BottomSheet';
import {
  GeminiKeyField,
  loadGeminiKey,
  looksLikeGeminiKey,
  saveGeminiKey,
  type GeminiKeyState,
} from './GeminiKeyField';

interface QuestionBankSheetProps {
  isOpen: boolean;
  onClose: () => void;
  bookId: string;
  bookName: string;
}

const MODES: { value: BankMode; label: string }[] = [
  { value: 'mix', label: 'আগের উপপ্রশ্ন থেকে' },
  { value: 'new', label: 'নতুন উপপ্রশ্ন' },
];

const chipClass = (active: boolean) =>
  `min-h-[44px] cursor-pointer rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
    active
      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
      : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent)]'
  }`;

const toggle = (list: number[], value: number) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function QuestionBankSheet({ isOpen, onClose, bookId, bookName }: QuestionBankSheetProps) {
  const isOnline = useOnlineStatus();
  const [nos, setNos] = useState<number[]>([]);
  // null = শিক্ষক সালে হাত দেননি, তাই সর্বশেষ সালগুলো বাছা থাকবে
  const [pickedYears, setPickedYears] = useState<number[] | null>(null);
  const [mode, setMode] = useState<BankMode>('mix');

  const [gemini, setGemini] = useState(loadGeminiKey);

  const changeGemini = (next: GeminiKeyState) => {
    setGemini(next);
    saveGeminiKey(next);
  };

  const availableYears = yearsFor(bookId, nos);
  const years = pickedYears
    ? availableYears.filter((y) => pickedYears.includes(y))
    : availableYears.slice(0, DEFAULT_YEAR_COUNT);
  const missing = years.length ? missingNumbers(bookId, nos, years) : [];

  let problem = '';
  if (!isOnline) problem = 'ইন্টারনেট সংযোগ নেই';
  else if (!nos.length) problem = 'প্রশ্ন নম্বর বাছুন';
  else if (!years.length) problem = 'অন্তত একটি সাল বাছুন';
  else if (missing.length) {
    const list = [...missing].sort((a, b) => a - b).map(toBn).join(', ');
    problem = `বাছাই করা সালে ${list} নম্বর প্রশ্ন নেই`;
  } else if (!gemini.inMumtahin && !looksLikeGeminiKey(gemini.key)) {
    problem = gemini.key ? 'API key সঠিক মনে হচ্ছে না' : 'জেমিনি API key দিন';
  }
  // key যায় # অংশে, যা সার্ভারে পাঠানো হয় না
  const keyHash = gemini.inMumtahin ? '' : `#gk=${encodeURIComponent(gemini.key)}`;
  const url = problem ? null : buildQuestionBankUrl(bookId, nos, { years, mode }) + keyHash;

  const actionClass =
    'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold';

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="নতুন প্রশ্ন বানান"
      maxWidthClass="max-w-lg"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 pb-3 pt-1 sm:px-6 sm:pt-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--ink)]">নতুন প্রশ্ন বানান</h2>
            <p className="truncate text-xs text-[var(--ink-muted)]">{bookName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      }
      bodyClassName="space-y-5 px-4 py-4 sm:px-6"
      footer={
        <div className="border-t border-[var(--border)] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 sm:px-6">
          {problem && (
            <p
              role="status"
              className="mb-2 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[var(--bronze)]"
            >
              {!isOnline && <WifiOff className="h-3.5 w-3.5 shrink-0" />}
              {problem}
            </p>
          )}
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${actionClass} bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]`}
            >
              মুমতাহিনে খুলুন
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className={`${actionClass} bg-[var(--surface-subtle)] text-[var(--ink-muted)]`}
            >
              মুমতাহিনে খুলুন
            </button>
          )}
          <p className="mt-2 text-center text-xs text-[var(--ink-muted)]">
            মুমতাহিনে গিয়ে ‘তৈরি করুন’ চাপুন
          </p>
        </div>
      }
    >
      <fieldset>
        <legend className="text-sm font-semibold text-[var(--ink)]">প্রশ্ন নম্বর</legend>
        <p className="mb-2 mt-0.5 text-xs text-[var(--ink-muted)]">
          যতটুকু পড়া হয়েছে তার প্রশ্ন নম্বর বাছুন
        </p>
        <div className="grid grid-cols-5 gap-2">
          {questionNumbers(bookId).map((no) => (
            <button
              key={no}
              type="button"
              aria-pressed={nos.includes(no)}
              onClick={() => setNos((prev) => toggle(prev, no))}
              className={chipClass(nos.includes(no))}
            >
              {toBn(no)}
            </button>
          ))}
        </div>
      </fieldset>

      {nos.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-[var(--ink)]">সাল</legend>
          <div className="grid grid-cols-4 gap-2">
            {availableYears.map((year) => (
              <button
                key={year}
                type="button"
                aria-pressed={years.includes(year)}
                onClick={() => setPickedYears(toggle(years, year))}
                className={chipClass(years.includes(year))}
              >
                {toBn(year)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-[var(--ink)]">ধরন</legend>
        <div className="grid grid-cols-2 gap-2">
          {MODES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={`${chipClass(mode === value)} px-2 py-2`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <GeminiKeyField value={gemini} onChange={changeGemini} />

      <p className="border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)]">
        ইবারত মূল কিতাবের সাথে মিলিয়ে নিন
      </p>
    </BottomSheet>
  );
}
