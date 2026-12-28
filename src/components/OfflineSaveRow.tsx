import { useEffect, useState } from 'react';
import { Check, HardDriveDownload, Loader2 } from 'lucide-react';
import type { QuestionEntry } from '../data/catalog';
import { countSaved, offlineSupported, saveForOffline } from '../utils/offline';
import { toBn } from '../utils/bn';

interface OfflineSaveRowProps {
  entries: QuestionEntry[];
  className?: string;
}

export function OfflineSaveRow({ entries, className = '' }: OfflineSaveRowProps) {
  const [saved, setSaved] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const [failed, setFailed] = useState(0);
  // `entries` is a new array on every render, so effects key on its ids.
  const key = entries.map((e) => e.id).join();

  useEffect(() => {
    let live = true;
    setFailed(0);
    if (offlineSupported) {
      countSaved(entries)
        .then((n) => live && setSaved(n))
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [key]);

  if (!offlineSupported || entries.length === 0) return null;

  const busy = done !== null;
  const complete = !busy && saved === entries.length;

  const save = async () => {
    setDone(0);
    setFailed(0);
    try {
      setFailed(await saveForOffline(entries, setDone));
      setSaved(await countSaved(entries));
    } catch {
      setFailed(entries.length);
    } finally {
      setDone(null);
    }
  };

  const label = busy
    ? `রাখা হচ্ছে ${toBn(done)}/${toBn(entries.length)}`
    : failed > 0
      ? `${toBn(failed)}টি বাকি, আবার চেষ্টা করুন`
      : complete
        ? 'অফলাইনে রাখা আছে'
        : 'অফলাইনে রাখুন';
  const Icon = busy ? Loader2 : complete ? Check : HardDriveDownload;

  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <p className="text-sm font-semibold text-[var(--ink)]">নেট ছাড়া পড়ার জন্য</p>
      <button
        type="button"
        onClick={save}
        disabled={busy}
        aria-live="polite"
        className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] disabled:cursor-default sm:min-h-[40px]"
      >
        <Icon className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
        <span>{label}</span>
      </button>
    </div>
  );
}
