import { useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import pathMap from '../data/mumtahinMap.json';
import { MUMTAHIN_IMPORT_ENABLED, openInMumtahin } from '../utils/mumtahinHandoff';

const PATHS: Record<string, string> = pathMap;

export function MumtahinButton({ entryId }: { entryId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = PATHS[entryId];
  if (!MUMTAHIN_IMPORT_ENABLED || !path) return null;

  const handleClick = async () => {
    setError('');
    setBusy(true);
    try {
      await openInMumtahin(`/mumtahin_json/${path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মুমতাহিনে পাঠানো যায়নি');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
        <span>মুমতাহিনে তৈরি করুন</span>
      </button>
      <span className="text-xs text-[var(--ink-muted)]">ছাপানোর আগে মূল কপির সাথে মিলিয়ে নিন</span>
      {error && <span role="alert" className="text-xs text-[var(--danger)]">{error}</span>}
    </div>
  );
}
