import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { shareSubmitLink } from '../utils/shareSubmit';

export function ShareSubmitButton({ className = '' }: { className?: string }) {
  const [note, setNote] = useState<string | null>(null);

  const share = async () => {
    const message = await shareSubmitLink();
    if (!message) return;
    setNote(message);
    window.setTimeout(() => setNote(null), 2500);
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-live="polite"
      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] ${className}`}
    >
      <Share2 className="h-3.5 w-3.5" />
      <span>{note ?? 'অন্যকে জানান'}</span>
    </button>
  );
}
