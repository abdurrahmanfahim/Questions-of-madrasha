// ফেসবুক / মেসেঞ্জার / ইনস্টাগ্রামের ভেতরের ব্রাউজারে ফাইল ডাউনলোড হয় না।
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;

export const isInAppBrowser = /FBAN|FBAV|FB_IAB|FB4A|FBIOS|Instagram|Messenger/i.test(ua);
export const isAndroid = /Android/i.test(ua);
export const GUIDE_EVENT = 'open-browser-guide';

/** ইন-অ্যাপ ব্রাউজার হলে গাইড খুলে true ফেরত দেয়, তখন ডাউনলোড চালানোর দরকার নেই */
export function blockInAppDownload(): boolean {
  if (!isInAppBrowser) return false;
  window.dispatchEvent(new Event(GUIDE_EVENT));
  return true;
}

export function openInBrowser() {
  const { host, pathname, search, href } = window.location;
  window.location.href = isAndroid
    ? `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`
    : href.replace(/^https:/, 'x-safari-https:');
}
