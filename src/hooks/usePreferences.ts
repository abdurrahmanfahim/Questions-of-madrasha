import { useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'makhzanul-theme';
const BOOKMARKS_STORAGE_KEY = 'makhzanul-bookmarks';

function readInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore storage errors
  }
  return false;
}

function readInitialBookmarks(): Set<string> {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

/** থিম ও বুকমার্ক, ব্রাউজারে সংরক্ষিত */
export function usePreferences() {
  const [isDark, setIsDark] = useState<boolean>(readInitialTheme);
  const [bookmarks, setBookmarks] = useState<Set<string>>(readInitialBookmarks);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(Array.from(bookmarks)));
    } catch {
      // ignore storage errors
    }
  }, [bookmarks]);

  return { isDark, setIsDark, bookmarks, setBookmarks };
}
