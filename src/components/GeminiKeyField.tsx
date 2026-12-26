import { Check, ExternalLink } from 'lucide-react';

const STORAGE_KEY = 'maqzan:gemini-key';
const IN_APP_KEY = 'maqzan:gemini-key-in-mumtahin';

export interface GeminiKeyState {
  key: string;
  /** শিক্ষক জানিয়েছেন মুমতাহিনে key আগেই যোগ করা আছে */
  inMumtahin: boolean;
}

const read = (name: string) => {
  try {
    return localStorage.getItem(name) ?? '';
  } catch {
    return '';
  }
};

const write = (name: string, value: string) => {
  try {
    if (value) localStorage.setItem(name, value);
    else localStorage.removeItem(name);
  } catch {
    // স্টোরেজ বন্ধ থাকলে শুধু এই সেশনে থাকবে
  }
};

export const loadGeminiKey = (): GeminiKeyState => ({
  key: read(STORAGE_KEY),
  inMumtahin: read(IN_APP_KEY) === '1',
});

export const saveGeminiKey = ({ key, inMumtahin }: GeminiKeyState) => {
  write(STORAGE_KEY, key);
  write(IN_APP_KEY, inMumtahin ? '1' : '');
};

/** গুগল key-র গড়ন বদলায়, তাই শুধু দৈর্ঘ্য ও ফাঁকা জায়গা দেখা হয় */
export const looksLikeGeminiKey = (key: string) => /^\S{30,}$/.test(key);

interface GeminiKeyFieldProps {
  value: GeminiKeyState;
  onChange: (next: GeminiKeyState) => void;
}

export function GeminiKeyField({ value, onChange }: GeminiKeyFieldProps) {
  const { key, inMumtahin } = value;

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-[var(--ink)]">
        জেমিনি API key (আবশ্যক)
      </legend>

      <button
        type="button"
        aria-pressed={inMumtahin}
        onClick={() => onChange({ key, inMumtahin: !inMumtahin })}
        className={`flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold ${
          inMumtahin
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
            : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-secondary)]'
        }`}
      >
        {inMumtahin && <Check className="h-4 w-4" />}
        মুমতাহিনে আগেই যোগ করা আছে
      </button>

      {!inMumtahin && (
        <>
          <input
            type="password"
            value={key}
            onChange={(e) => onChange({ key: e.target.value.trim(), inMumtahin })}
            placeholder="অথবা এখানে key পেস্ট করুন"
            aria-label="জেমিনি API key"
            autoComplete="off"
            spellCheck={false}
            className="mt-2 min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
          />
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            key এই ডিভাইসে জমা থাকে। কাউকে দেবেন না।
          </p>

          <details className="mt-2 rounded-lg border border-[var(--border)] px-3">
            <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-[var(--accent)]">
              API key কীভাবে পাবেন?
            </summary>
            <ol className="list-decimal space-y-1 pb-2 pl-5 text-sm text-[var(--ink-secondary)]">
              <li>নিচের লিংকে গিয়ে Google (Gmail) অ্যাকাউন্টে সাইন ইন করুন।</li>
              <li>শর্ত এলে পড়ে সম্মতি দিন।</li>
              <li>“Create API key” চাপুন। প্রজেক্ট চাইলে একটি বাছুন বা নতুন বানান।</li>
              <li>তৈরি হওয়া key কপি করে উপরের ঘরে পেস্ট করুন।</li>
            </ol>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="mb-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--accent)] underline"
            >
              Google AI Studio খুলুন
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </details>
        </>
      )}
    </fieldset>
  );
}
