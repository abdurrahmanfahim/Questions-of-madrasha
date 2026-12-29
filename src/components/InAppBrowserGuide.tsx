import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Pointer } from 'lucide-react';
import { GUIDE_EVENT, isAndroid, isInAppBrowser, openInBrowser } from '../utils/inApp';

const SEEN_KEY = 'makhzanul-inapp-guide-seen';

// hand: আঙুলের ডগা কোথায় থাকবে (মক-পর্দার % হিসেবে)
const SCENES = isAndroid
  ? [
      { id: 'open', hand: [62, 66], text: 'নিচের “ব্রাউজারে খুলুন” বাটনে চাপ দিন' },
      { id: 'continue', hand: [87, 81], text: 'বার্তা এলে ডান পাশের “CONTINUE” লেখায় চাপ দিন' },
      { id: 'download', hand: [62, 66], text: 'ব্রাউজারে খুলে গেলে “ডাউনলোড” চাপুন' },
    ]
  : [
      { id: 'dots', hand: [92, 9], text: 'উপরে বা নিচে থাকা ⋯ মেনুতে চাপ দিন' },
      { id: 'menu', hand: [84, 41], text: '“Open in external browser” বেছে নিন' },
      { id: 'download', hand: [62, 66], text: 'ব্রাউজারে খুলে গেলে “ডাউনলোড” চাপুন' },
    ];

function Demo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setStep((s) => (s + 1) % SCENES.length), 2400);
    return () => clearTimeout(t);
  }, [step]);

  const { id, hand, text } = SCENES[step];
  const chip = 'absolute left-1/2 top-[62%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]';

  return (
    <>
      <ol className="hidden list-decimal space-y-1 pl-5 text-sm motion-reduce:block">
        {SCENES.map((s) => <li key={s.id}>{s.text}</li>)}
      </ol>
      <div className="motion-reduce:hidden">
        <div aria-hidden className="pointer-events-none relative h-48 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)]">
          <div className="flex h-8 items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-3 text-[11px] text-[var(--ink-muted)]">
            <span>{id === 'download' ? '🌐 Chrome / Safari' : '✕  Facebook'}</span>
            <span className="text-base font-bold">⋯</span>
          </div>

          {(id === 'open' || id === 'download') && (
            <div className={chip}>
              {id === 'open' ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              {id === 'open' ? 'ব্রাউজারে খুলুন' : 'ডাউনলোড'}
            </div>
          )}

          {id === 'continue' && (
            <div className="absolute inset-x-0 bottom-0 top-8 flex items-center bg-black/55 px-2">
              <div className="guide-rise w-full bg-[#3b3c3e] px-4 py-3 text-left text-white shadow-2xl">
                <p className="text-sm">You’re leaving our app</p>
                <p className="mt-1 text-[11px] leading-snug">The website you’re viewing is attempting to open an external app. Would you like to continue?</p>
                <div className="mt-3 flex justify-end gap-5 text-xs font-bold">
                  <span>GO BACK</span>
                  <span>CONTINUE</span>
                </div>
              </div>
            </div>
          )}

          {id === 'menu' && (
            <div className="guide-rise absolute right-2 top-9 w-52 rounded-lg border border-neutral-200 bg-white py-1 text-xs text-neutral-800 shadow-xl">
              <p className="px-3 py-2">Refresh</p>
              <p className="bg-amber-100 px-3 py-2 font-bold">Open in external browser</p>
              <p className="px-3 py-2">Copy link</p>
            </div>
          )}

          {/* হাত-কার্সর: এক জায়গা থেকে আরেক জায়গায় সরে গিয়ে চাপ দেয় */}
          <div className="absolute z-10 transition-all duration-700 ease-in-out" style={{ left: `${hand[0]}%`, top: `${hand[1]}%` }}>
            <span key={`r${step}`} className="guide-ripple absolute -left-4 -top-4 h-8 w-8 rounded-full border-2 border-amber-500" />
            <span key={`h${step}`} className="guide-press absolute -left-[13px] -top-[3px] block">
              <Pointer className="h-9 w-9 fill-white text-neutral-900 drop-shadow-md" strokeWidth={1.6} />
            </span>
          </div>
        </div>

        <p className="mt-2 min-h-[40px] text-center text-sm font-medium text-[var(--ink)]">{text}</p>
        <div className="flex justify-center">
          {SCENES.map((s, i) => (
            <button key={s.id} type="button" aria-label={s.text} onClick={() => setStep(i)} className="cursor-pointer p-1.5">
              <span className={`block h-2 rounded-full ${i === step ? 'w-5 bg-[var(--accent)]' : 'w-2 bg-[var(--border-strong)]'}`} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function InAppBrowserGuide() {
  const [open, setOpen] = useState(false);
  const [banner, setBanner] = useState(() => {
    if (!isInAppBrowser) return false;
    try {
      return sessionStorage.getItem(SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(GUIDE_EVENT, show);
    return () => window.removeEventListener(GUIDE_EVENT, show);
  }, []);

  const dismissBanner = () => {
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setBanner(false);
  };

  const close = () => setOpen(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      window.prompt('লিংকটি কপি করুন', window.location.href);
    }
  };

  const secondary = 'flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] text-sm font-medium';

  if (!open) {
    if (!banner) return null;
    return (
      <div className="fixed inset-x-2 bottom-20 z-40 mx-auto flex max-w-sm items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-2 pl-3 text-[var(--ink)] shadow-xl">
        <p className="flex-1 text-sm">ডাউনলোড করতে ব্রাউজারে খুলুন</p>
        <button type="button" onClick={() => setOpen(true)} className="min-h-[40px] cursor-pointer rounded-lg bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-contrast)]">
          কীভাবে?
        </button>
        <button type="button" aria-label="বন্ধ করুন" onClick={dismissBanner} className="h-10 w-8 cursor-pointer text-lg">✕</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="inapp-title" className="guide-rise max-h-full w-full max-w-sm overflow-y-auto rounded-t-2xl bg-[var(--surface)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-[var(--ink)] sm:rounded-2xl">
        <h2 id="inapp-title" className="text-base font-bold">এখান থেকে ডাউনলোড হবে না</h2>
        <p className="mb-3 text-sm text-[var(--ink-muted)]">ফেসবুক/মেসেঞ্জারের ভেতর থেকে ফাইল নামানো যায় না। আগে ব্রাউজারে খুলুন।</p>
        <Demo />
        <button type="button" onClick={openInBrowser} className="mt-2 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent)] font-semibold text-[var(--accent-contrast)] active:scale-95">
          <ExternalLink className="h-4 w-4" /> ব্রাউজারে খুলুন
        </button>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={copy} className={secondary}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'কপি হয়েছে' : 'লিংক কপি'}
          </button>
          <button type="button" onClick={close} className={secondary}>বুঝেছি</button>
        </div>
      </div>
    </div>
  );
}
