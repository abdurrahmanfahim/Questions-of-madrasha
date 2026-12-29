import { InAppBrowserGuide } from './components/InAppBrowserGuide';
import { blockInAppDownload } from './utils/inApp';
import { matchesSearch } from './utils/search';
import { toBn } from './utils/bn';
import { parsePath, routeTitle, routeToPath } from './utils/routes';
import { Fragment, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Bookmark,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
  RotateCcw,
  Check,
  AlertCircle,
  BookOpen,
  ChevronRight,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  JAMATS,
  BOOKS,
  ENTRIES,
  ALL_YEARS,
  type QuestionEntry,
} from './data/catalog';
import type { PromotedApp } from './data/siteConfig';
import {
  downloadEntriesAsZip,
  type ZipProgressState,
} from './utils/zipDownloader';
import { Header } from './components/Header';
import { BottomNav, type AppTab } from './components/BottomNav';
import { FolderBrowser } from './components/FolderBrowser';
import { DownloadsView } from './components/DownloadsView';
import { AboutView } from './components/AboutView';
import type { PreviewMode } from './components/PdfPreviewModal';
import { ZipProgressModal } from './components/ZipProgressModal';
import { AppsShowcaseModal } from './components/AppsShowcaseModal';
import { InstallPromptBanner } from './components/PWAInstallButton';
import { SubmitQuestionModal } from './components/SubmitQuestionModal';
import { BottomSheet } from './components/BottomSheet';
import {
  AppBannerCarousel,
  chunkItems,
  shouldShowBannerAfterChunk,
} from './components/AppBannerCarousel';
import {
  getMumtahinJsonPath,
  openInMumtahin,
} from './utils/mumtahinHandoff';
import { ENABLE_MUMTAHIN_QUESTION_BANK } from './utils/mumtahinQuestionBank';
import { QuestionBankSheet } from './components/QuestionBankSheet';
import { QuestionBankView } from './components/QuestionBankView';

// The paper viewer brings in pdf.js, so it loads on first use.
const PdfPreviewModal = lazy(() =>
  import('./components/PdfPreviewModal').then((m) => ({ default: m.PdfPreviewModal }))
);

const THEME_STORAGE_KEY = 'makhzanul-theme';
const BOOKMARKS_STORAGE_KEY = 'makhzanul-bookmarks';
const LAST_VIEWED_STORAGE_KEY = 'makhzanul-last-viewed';

type SortOption = 'year-desc' | 'year-asc' | 'book-asc';
type ViewMode = 'cards' | 'list';
type NavAnimClass = 'nav-slide-left' | 'nav-slide-right' | 'nav-fade-in';

interface NavSnapshot {
  __makhzanNav: true;
  tab: AppTab;
  jamat: string | null;
  book: string | null;
  searchOpen: boolean;
  previewEntryId: string | null;
  appsOpen: boolean;
  submitOpen: boolean;
  filterOpen: boolean;
  bankBook: string | null;
  depth: number;
}

function getViewKey(
  tab: AppTab,
  jamat: string | null,
  book: string | null,
  searchActive: boolean
): string {
  if (searchActive) return 'search';
  if (tab === 'home') {
    if (jamat && book) return `home:${jamat}:${book}`;
    if (jamat) return `home:${jamat}`;
    return 'home:root';
  }
  return `tab:${tab}`;
}

function isNavSnapshot(value: unknown): value is NavSnapshot {
  return (
    typeof value === 'object' &&
    value !== null &&
    '__makhzanNav' in value &&
    (value as { __makhzanNav: unknown }).__makhzanNav === true
  );
}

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

export default function App() {
  const isOnline = useOnlineStatus();
  const [isDark, setIsDark] = useState<boolean>(readInitialTheme);
  const [bookmarks, setBookmarks] = useState<Set<string>>(readInitialBookmarks);

  // Navigation state: Folder-first Home is default
  const [initialRoute] = useState(() => parsePath(window.location.pathname));
  const [activeTab, setActiveTab] = useState<AppTab>(initialRoute.tab);
  const [folderJamatSlug, setFolderJamatSlug] = useState<string | null>(initialRoute.jamat);
  const [folderBookId, setFolderBookId] = useState<string | null>(initialRoute.book);

  // Global search
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // View transition animation
  const [navAnimClass, setNavAnimClass] = useState<NavAnimClass>('nav-fade-in');

  // Enhanced "All Questions" tab filters
  const [selectedJamat, setSelectedJamat] = useState<string>('all');
  const [selectedYears, setSelectedYears] = useState<Set<string>>(new Set());
  const [selectedBookId, setSelectedBookId] = useState<string>('all');
  const [showBookmarksOnly, setShowBookmarksOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('year-desc');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);

  // Selection, preview, modals & feedback
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState<boolean>(false);
  const [previewEntryId, setPreviewEntryId] = useState<string | null>(initialRoute.previewEntryId);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('pdf');
  const [appsModalOpen, setAppsModalOpen] = useState<boolean>(false);
  const [appsInitialAppId, setAppsInitialAppId] = useState<PromotedApp['id'] | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState<boolean>(initialRoute.submitOpen ?? false);
  const [submitBookId, setSubmitBookId] = useState<string | null>(null);
  const [openingMumtahinEntryId, setOpeningMumtahinEntryId] = useState<string | null>(null);
  const [bankBook, setBankBook] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'warning';
    action?: { label: string; href: string };
  } | null>(null);

  const [zipState, setZipState] = useState<ZipProgressState | null>(null);
  const zipAbortRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const scrollMapRef = useRef<Map<string, number>>(new Map());
  // Stays true after the first paper so the viewer is not remounted each time.
  const viewerNeeded = useRef(false);
  if (previewEntryId) viewerNeeded.current = true;
  const historyDepthRef = useRef<number>(0);
  const ignoreNextPopRef = useRef<boolean>(false);
  const ignorePopTimerRef = useRef<number | null>(null);
  const currentViewKeyRef = useRef<string>('home:root');
  const currentSnapRef = useRef<Omit<NavSnapshot, '__makhzanNav' | 'depth'>>({
    tab: 'home',
    jamat: null,
    book: null,
    searchOpen: false,
    previewEntryId: null,
    appsOpen: false,
    submitOpen: false,
    filterOpen: false,
    bankBook: null,
  });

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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (ignorePopTimerRef.current) window.clearTimeout(ignorePopTimerRef.current);
      if (zipAbortRef.current) zipAbortRef.current.abort();
    };
  }, []);

  const showToast = useCallback(
    (
      message: string,
      tone: 'info' | 'warning' = 'info',
      action?: { label: string; href: string }
    ) => {
      setToast({ message, tone, action });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, action ? 10000 : 4500);
    },
    []
  );

  const isSearching = searchOpen && searchQuery.trim().length > 0;
  const viewKey = getViewKey(activeTab, folderJamatSlug, folderBookId, isSearching);

  // Keep refs fresh for popstate & scroll memory without stale closures
  currentViewKeyRef.current = viewKey;
  currentSnapRef.current = {
    tab: activeTab,
    jamat: folderJamatSlug,
    book: folderBookId,
    searchOpen,
    previewEntryId,
    appsOpen: appsModalOpen,
    submitOpen: submitModalOpen,
    filterOpen: mobileFilterOpen,
    bankBook,
  };

  const saveCurrentScroll = useCallback(() => {
    scrollMapRef.current.set(currentViewKeyRef.current, window.scrollY);
  }, []);

  const restoreScrollForKey = useCallback((key: string, fallback = 0) => {
    const saved = scrollMapRef.current.get(key) ?? fallback;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: saved, behavior: 'auto' });
    });
  }, []);

  const pushNavState = useCallback(
    (partial: Partial<Omit<NavSnapshot, '__makhzanNav' | 'depth'>>) => {
      const next: Omit<NavSnapshot, '__makhzanNav' | 'depth'> = {
        ...currentSnapRef.current,
        ...partial,
      };
      const nextDepth = historyDepthRef.current + 1;
      historyDepthRef.current = nextDepth;
      ignoreNextPopRef.current = false;
      if (ignorePopTimerRef.current) {
        window.clearTimeout(ignorePopTimerRef.current);
        ignorePopTimerRef.current = null;
      }
      const snap: NavSnapshot = { __makhzanNav: true, ...next, depth: nextDepth };
      try {
        window.history.pushState(snap, '', routeToPath(next));
      } catch {
        // ignore history errors in restricted sandboxes
      }
      currentSnapRef.current = next;
      setActiveTab(next.tab);
      setFolderJamatSlug(next.jamat);
      setFolderBookId(next.book);
      setSearchOpen(next.searchOpen);
      setPreviewEntryId(next.previewEntryId);
      setAppsModalOpen(next.appsOpen);
      setSubmitModalOpen(next.submitOpen);
      setMobileFilterOpen(next.filterOpen);
      setBankBook(next.bankBook);
    },
    []
  );

  const replaceNavState = useCallback(
    (partial: Partial<Omit<NavSnapshot, '__makhzanNav' | 'depth'>>) => {
      const next: Omit<NavSnapshot, '__makhzanNav' | 'depth'> = {
        ...currentSnapRef.current,
        ...partial,
      };
      const snap: NavSnapshot = { __makhzanNav: true, ...next, depth: historyDepthRef.current };
      try {
        window.history.replaceState(snap, '', routeToPath(next));
      } catch {
        // ignore history errors
      }
      currentSnapRef.current = next;
    },
    []
  );

  // Immediately close UI state first (so × / drag-dismiss / backdrop ALWAYS work in 0ms),
  // then safely reconcile the browser history entry without leaving ghost entries.
  const popOrReplaceClose = useCallback(
    (partial: Partial<Omit<NavSnapshot, '__makhzanNav' | 'depth'>>, canPop: boolean) => {
      const next: Omit<NavSnapshot, '__makhzanNav' | 'depth'> = {
        ...currentSnapRef.current,
        ...partial,
      };
      currentSnapRef.current = next;
      setActiveTab(next.tab);
      setFolderJamatSlug(next.jamat);
      setFolderBookId(next.book);
      setSearchOpen(next.searchOpen);
      setPreviewEntryId(next.previewEntryId);
      setAppsModalOpen(next.appsOpen);
      setSubmitModalOpen(next.submitOpen);
      setMobileFilterOpen(next.filterOpen);
      setBankBook(next.bankBook);

      if (canPop && historyDepthRef.current > 0) {
        historyDepthRef.current = Math.max(0, historyDepthRef.current - 1);
        ignoreNextPopRef.current = true;
        if (ignorePopTimerRef.current) window.clearTimeout(ignorePopTimerRef.current);
        ignorePopTimerRef.current = window.setTimeout(() => {
          ignoreNextPopRef.current = false;
          ignorePopTimerRef.current = null;
        }, 250);
        try {
          window.history.back();
        } catch {
          ignoreNextPopRef.current = false;
          replaceNavState(partial);
        }
      } else {
        replaceNavState(partial);
      }
    },
    [replaceNavState]
  );

  // Initialize history snapshot and listen for hardware/browser Back & Forward
  useEffect(() => {
    // A reload keeps the browser's history stack, so keep its depth too.
    const previous = window.history.state;
    const depth = isNavSnapshot(previous) ? previous.depth : 0;
    historyDepthRef.current = depth;
    const initialSnap: NavSnapshot = {
      __makhzanNav: true,
      ...initialRoute,
      searchOpen: false,
      appsOpen: false,
      submitOpen: initialRoute.submitOpen ?? false,
      filterOpen: false,
      bankBook: null,
      depth,
    };
    try {
      window.history.replaceState(initialSnap, '', routeToPath(initialRoute));
    } catch {
      // ignore history errors
    }

    const handlePopState = (event: PopStateEvent) => {
      // Ignore the synthetic popstate triggered when we already closed state directly
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        if (ignorePopTimerRef.current) {
          window.clearTimeout(ignorePopTimerRef.current);
          ignorePopTimerRef.current = null;
        }
        // The entry we landed on may be older than the UI, so bring its URL up to date.
        window.history.replaceState(
          { __makhzanNav: true, ...currentSnapRef.current, depth: historyDepthRef.current },
          '',
          routeToPath(currentSnapRef.current)
        );
        return;
      }

      const prevKey = currentViewKeyRef.current;
      scrollMapRef.current.set(prevKey, window.scrollY);

      const raw = event.state;
      const snap: NavSnapshot = isNavSnapshot(raw)
        ? raw
        : { ...initialSnap, ...parsePath(window.location.pathname), depth: 0 };
      const prevDepth = historyDepthRef.current;
      historyDepthRef.current = snap.depth;

      const prevSnap = currentSnapRef.current;
      currentSnapRef.current = {
        tab: snap.tab,
        jamat: snap.jamat,
        book: snap.book,
        searchOpen: snap.searchOpen,
        previewEntryId: snap.previewEntryId,
        appsOpen: snap.appsOpen,
        submitOpen: snap.submitOpen,
        filterOpen: snap.filterOpen,
        bankBook: snap.bankBook ?? null,
      };

      // Clear search query when hardware Back closes search mode
      if (prevSnap.searchOpen && !snap.searchOpen) {
        setSearchQuery('');
      }

      setActiveTab(snap.tab);
      setFolderJamatSlug(snap.jamat);
      setFolderBookId(snap.book);
      setSearchOpen(snap.searchOpen);
      setPreviewEntryId(snap.previewEntryId);
      setAppsModalOpen(snap.appsOpen);
      setSubmitModalOpen(snap.submitOpen);
      setMobileFilterOpen(snap.filterOpen);
      setBankBook(snap.bankBook ?? null);

      const nextKey = getViewKey(snap.tab, snap.jamat, snap.book, snap.searchOpen && prevSnap.searchOpen);
      if (nextKey !== prevKey) {
        const isTabSwitch = snap.tab !== prevSnap.tab;
        if (isTabSwitch) {
          setNavAnimClass('nav-fade-in');
        } else {
          // Back enters from left; forward enters from right
          setNavAnimClass(snap.depth <= prevDepth ? 'nav-slide-left' : 'nav-slide-right');
        }
        restoreScrollForKey(nextKey, 0);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [restoreScrollForKey, initialRoute]);

  const [lastViewedId, setLastViewedId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_VIEWED_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!previewEntryId) return;
    setLastViewedId(previewEntryId);
    try {
      localStorage.setItem(LAST_VIEWED_STORAGE_KEY, previewEntryId);
    } catch {
      // storage may be unavailable
    }
  }, [previewEntryId]);

  useEffect(() => {
    document.title = routeTitle({
      tab: activeTab,
      jamat: folderJamatSlug,
      book: folderBookId,
      previewEntryId,
      submitOpen: submitModalOpen,
    });
  }, [activeTab, folderJamatSlug, folderBookId, previewEntryId, submitModalOpen]);

  // Allow Escape key to exit search bar on desktop when no modal is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        searchOpen &&
        !previewEntryId &&
        !appsModalOpen &&
        !submitModalOpen &&
        !mobileFilterOpen
      ) {
        setSearchQuery('');
        popOrReplaceClose({ searchOpen: false }, true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, previewEntryId, appsModalOpen, submitModalOpen, mobileFilterOpen, popOrReplaceClose]);

  const activeJamatMeta = useMemo(
    () => (selectedJamat === 'all' ? null : JAMATS.find((j) => j.slug === selectedJamat) || null),
    [selectedJamat]
  );

  const availableBooks = useMemo(() => {
    return selectedJamat === 'all'
      ? BOOKS.filter((b) => b.years.length > 0)
      : BOOKS.filter((b) => b.jamatSlug === selectedJamat && b.years.length > 0);
  }, [selectedJamat]);

  useEffect(() => {
    if (selectedBookId !== 'all' && !availableBooks.some((b) => b.id === selectedBookId)) {
      setSelectedBookId('all');
    }
  }, [availableBooks, selectedBookId]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return ENTRIES.filter((entry) => {
      const haystack = `${entry.bookName} ${entry.arabicName} ${entry.jamatName} ${entry.year} ${entry.fileName}`;
      return matchesSearch(haystack, q);
    }).sort(
      (a, b) =>
        Number(b.year) - Number(a.year) ||
        a.jamatName.localeCompare(b.jamatName, 'bn') ||
        a.bookName.localeCompare(b.bookName, 'bn')
    );
  }, [searchQuery]);

  const filteredEntries = useMemo(() => {
    const list = ENTRIES.filter((entry) => {
      if (selectedJamat !== 'all' && entry.jamatSlug !== selectedJamat) return false;
      if (selectedBookId !== 'all' && entry.bookId !== selectedBookId) return false;
      if (selectedYears.size > 0 && !selectedYears.has(entry.year)) return false;
      if (showBookmarksOnly && !bookmarks.has(entry.id)) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'year-desc') {
      sorted.sort(
        (a, b) =>
          Number(b.year) - Number(a.year) ||
          a.jamatName.localeCompare(b.jamatName, 'bn') ||
          a.bookName.localeCompare(b.bookName, 'bn')
      );
    } else if (sortBy === 'year-asc') {
      sorted.sort(
        (a, b) =>
          Number(a.year) - Number(b.year) ||
          a.jamatName.localeCompare(b.jamatName, 'bn') ||
          a.bookName.localeCompare(b.bookName, 'bn')
      );
    } else {
      sorted.sort(
        (a, b) =>
          a.bookName.localeCompare(b.bookName, 'bn') ||
          Number(b.year) - Number(a.year)
      );
    }
    return sorted;
  }, [selectedJamat, selectedBookId, selectedYears, showBookmarksOnly, bookmarks, sortBy]);

  const groupedByBook = useMemo(() => {
    const map = new Map<
      string,
      {
        bookId: string;
        bookName: string;
        arabicName: string;
        jamatSlug: string;
        jamatName: string;
        entries: QuestionEntry[];
      }
    >();

    for (const entry of filteredEntries) {
      let group = map.get(entry.bookId);
      if (!group) {
        group = {
          bookId: entry.bookId,
          bookName: entry.bookName,
          arabicName: entry.arabicName,
          jamatSlug: entry.jamatSlug,
          jamatName: entry.jamatName,
          entries: [],
        };
        map.set(entry.bookId, group);
      }
      group.entries.push(entry);
    }

    const groups = Array.from(map.values());
    for (const group of groups) {
      group.entries.sort((a, b) =>
        sortBy === 'year-asc'
          ? Number(a.year) - Number(b.year)
          : Number(b.year) - Number(a.year)
      );
    }
    if (sortBy === 'book-asc') {
      groups.sort((a, b) => a.bookName.localeCompare(b.bookName, 'bn'));
    }
    return groups;
  }, [filteredEntries, sortBy]);

  // Sequence used by PDF preview prev/next arrows
  const activePreviewList = useMemo(() => {
    if (isSearching) return searchResults;
    const homeBookId =
      activeTab === 'home'
        ? folderBookId ?? ENTRIES.find((e) => e.id === previewEntryId)?.bookId
        : null;
    if (homeBookId) {
      return ENTRIES.filter((e) => e.bookId === homeBookId).sort(
        (a, b) => Number(b.year) - Number(a.year)
      );
    }
    return filteredEntries;
  }, [isSearching, searchResults, activeTab, folderBookId, previewEntryId, filteredEntries]);

  const hasActiveFilters =
    selectedJamat !== 'all' ||
    selectedYears.size > 0 ||
    selectedBookId !== 'all' ||
    showBookmarksOnly;

  const toggleBookmark = useCallback((entryId: string) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(entryId)) {
        next.delete(entryId);
      } else {
        next.add(entryId);
      }
      return next;
    });
  }, []);

  const toggleYear = (year: string) => {
    setSelectedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) {
        next.delete(year);
      } else {
        next.add(year);
      }
      return next;
    });
  };

  const toggleSelectEntry = (entryId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(entryId)) {
        next.delete(entryId);
      } else {
        next.add(entryId);
      }
      return next;
    });
  };

  const toggleSelectGroup = (entries: QuestionEntry[]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = entries.every((e) => next.has(e.id));
      for (const e of entries) {
        if (allSelected) {
          next.delete(e.id);
        } else {
          next.add(e.id);
        }
      }
      return next;
    });
  };

  const allFilteredSelected =
    filteredEntries.length > 0 && filteredEntries.every((e) => selectedIds.has(e.id));

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const e of filteredEntries) next.delete(e.id);
      } else {
        for (const e of filteredEntries) next.add(e.id);
      }
      return next;
    });
  };

  const resetAllFilters = useCallback(() => {
    setSelectedJamat('all');
    setSelectedYears(new Set());
    setSelectedBookId('all');
    setShowBookmarksOnly(false);
  }, []);

  const handleSelectTab = (tab: AppTab) => {
    saveCurrentScroll();
    if (tab === 'home' && activeTab === 'home') {
      if (folderBookId || folderJamatSlug || searchOpen) {
        setSearchQuery('');
        setNavAnimClass('nav-slide-right');
        pushNavState({ tab: 'home', jamat: null, book: null, searchOpen: false, filterOpen: false });
        scrollMapRef.current.set('home:root', 0);
        window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (tab === activeTab && !searchOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextKey = getViewKey(tab, folderJamatSlug, folderBookId, false);
    if (searchQuery) setSearchQuery('');
    setNavAnimClass('nav-fade-in');
    pushNavState({ tab, searchOpen: false, filterOpen: false });
    restoreScrollForKey(nextKey, 0);
  };

  const handleLogoClick = () => {
    saveCurrentScroll();
    setSearchQuery('');
    if (activeTab === 'home' && !folderJamatSlug && !folderBookId && !searchOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setNavAnimClass('nav-slide-left');
    pushNavState({ tab: 'home', jamat: null, book: null, searchOpen: false, filterOpen: false });
    scrollMapRef.current.set('home:root', 0);
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  };

  const handleOpenJamat = (slug: string | null) => {
    saveCurrentScroll();
    if (slug) {
      setNavAnimClass('nav-slide-right');
      pushNavState({ tab: 'home', jamat: slug, book: null, searchOpen: false });
      const nextKey = getViewKey('home', slug, null, false);
      scrollMapRef.current.set(nextKey, 0);
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    } else {
      setNavAnimClass('nav-slide-left');
      popOrReplaceClose({ tab: 'home', jamat: null, book: null, searchOpen: false }, false);
      restoreScrollForKey('home:root', 0);
    }
  };

  const handleOpenBook = (bookId: string | null) => {
    saveCurrentScroll();
    if (bookId && folderJamatSlug) {
      setNavAnimClass('nav-slide-right');
      pushNavState({ tab: 'home', jamat: folderJamatSlug, book: bookId, searchOpen: false });
      const nextKey = getViewKey('home', folderJamatSlug, bookId, false);
      scrollMapRef.current.set(nextKey, 0);
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    } else {
      setNavAnimClass('nav-slide-left');
      popOrReplaceClose({ tab: 'home', jamat: folderJamatSlug, book: null, searchOpen: false }, false);
      restoreScrollForKey(getViewKey('home', folderJamatSlug, null, false), 0);
    }
  };

  const handleHeaderBack = () => {
    saveCurrentScroll();
    setNavAnimClass('nav-slide-left');
    const topState = isNavSnapshot(window.history.state) ? window.history.state : null;
    if (folderBookId) {
      const targetKey = getViewKey('home', folderJamatSlug, null, false);
      const canPop = Boolean(topState && topState.tab === 'home' && topState.book === folderBookId);
      popOrReplaceClose({ book: null }, canPop);
      restoreScrollForKey(targetKey, 0);
      return;
    }
    if (folderJamatSlug) {
      const canPop = Boolean(
        topState && topState.tab === 'home' && topState.jamat === folderJamatSlug && !topState.book
      );
      popOrReplaceClose({ jamat: null, book: null }, canPop);
      restoreScrollForKey('home:root', 0);
    }
  };

  const handleOpenSearch = () => {
    if (searchOpen) return;
    saveCurrentScroll();
    pushNavState({ searchOpen: true });
  };

  const handleCloseSearch = () => {
    setSearchQuery('');
    const targetKey = getViewKey(activeTab, folderJamatSlug, folderBookId, false);
    popOrReplaceClose({ searchOpen: false }, searchOpen);
    restoreScrollForKey(targetKey, 0);
  };

  const handleOpenPreview = (entryId: string, mode: PreviewMode = 'pdf') => {
    setPreviewMode(mode);
    pushNavState({ previewEntryId: entryId });
  };

  const handleClosePreview = () => {
    const canPop = Boolean(previewEntryId) && !appsModalOpen && !submitModalOpen && !mobileFilterOpen;
    popOrReplaceClose({ previewEntryId: null }, canPop);
  };

  const handleOpenAppBanner = useCallback(
    (appId: PromotedApp['id']) => {
      setAppsInitialAppId(appId);
      if (appsModalOpen) return;
      pushNavState({ appsOpen: true });
    },
    [appsModalOpen, pushNavState]
  );

  const handleCloseAppsModal = () => {
    const canPop = appsModalOpen && !submitModalOpen;
    popOrReplaceClose({ appsOpen: false }, canPop);
  };

  const handleOpenSubmitModal = (bookId?: string) => {
    if (submitModalOpen) return;
    setSubmitBookId(bookId ?? null);
    pushNavState({ submitOpen: true });
  };

  const handleCloseSubmitModal = () => {
    popOrReplaceClose({ submitOpen: false }, submitModalOpen);
  };

  const handleOpenMobileFilter = () => {
    if (mobileFilterOpen) return;
    pushNavState({ filterOpen: true });
  };

  const handleCloseMobileFilter = () => {
    popOrReplaceClose({ filterOpen: false }, mobileFilterOpen);
  };

  const handleOpenQuestionBank = (bookId: string | null) => {
    if (bankBook || !bookId) return;
    pushNavState({ bankBook: bookId });
  };

  const handleCloseQuestionBank = () => {
    popOrReplaceClose({ bankBook: null }, Boolean(bankBook));
  };

  const startZipDownload = useCallback(
    async (entries: QuestionEntry[], fileName: string, title: string) => {
      if (blockInAppDownload()) return;
      if (entries.length === 0) {
        showToast('ডাউনলোডের জন্য কোনো প্রশ্ন পাওয়া যায়নি।', 'warning');
        return;
      }
      if (zipAbortRef.current) {
        zipAbortRef.current.abort();
      }
      const controller = new AbortController();
      zipAbortRef.current = controller;

      try {
        await downloadEntriesAsZip(entries, fileName, title, setZipState, controller.signal);
      } catch {
        setZipState({
          phase: 'error',
          title,
          total: entries.length,
          processed: 0,
          added: 0,
          missing: [],
          currentName: 'ZIP তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
          percent: 0,
        });
      }
    },
    [showToast]
  );

  const handleCancelZip = () => {
    if (zipAbortRef.current) {
      zipAbortRef.current.abort();
    }
  };

  const isSelecting = selectionMode || selectedIds.size > 0;

  const handleToggleSelectionMode = useCallback(() => {
    setSelectionMode((prev) => {
      if (prev) {
        setSelectedIds(new Set());
        return false;
      }
      return true;
    });
  }, []);

  const handleOpenInMumtahin = useCallback(
    async (entryId: string) => {
      const jsonPath = getMumtahinJsonPath(entryId);
      if (!jsonPath) {
        showToast('প্রশ্নপত্রের ফাইল পাওয়া যায়নি', 'warning');
        return;
      }

      setOpeningMumtahinEntryId(entryId);
      try {
        await openInMumtahin(jsonPath);
        showToast(
          'মুমতাহিনে প্রশ্নপত্র পাঠানো হচ্ছে। ব্যবহারের আগে মূল কপির সাথে মিলিয়ে নিন।',
          'info'
        );
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'মুমতাহিনে পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
        showToast(message, 'warning');
      } finally {
        setOpeningMumtahinEntryId(null);
      }
    },
    [showToast]
  );

  const handleDownloadSelected = () => {
    const entries = ENTRIES.filter((e) => selectedIds.has(e.id));
    startZipDownload(
      entries,
      `মাখযানুল-আসইলাহ-নির্বাচিত-${entries.length}.zip`,
      `নির্বাচিত ${toBn(entries.length)}টি প্রশ্ন (ZIP)`
    );
  };

  const previewIndex = useMemo(
    () => (previewEntryId ? activePreviewList.findIndex((e) => e.id === previewEntryId) : -1),
    [activePreviewList, previewEntryId]
  );

  const previewEntry = useMemo(() => {
    if (!previewEntryId) return null;
    if (previewIndex >= 0) return activePreviewList[previewIndex];
    return ENTRIES.find((e) => e.id === previewEntryId) || null;
  }, [activePreviewList, previewEntryId, previewIndex]);

  const handlePreviewNavigate = useCallback(
    (direction: 'prev' | 'next') => {
      if (previewIndex < 0) return;
      const nextIdx = direction === 'prev' ? previewIndex - 1 : previewIndex + 1;
      if (nextIdx >= 0 && nextIdx < activePreviewList.length) {
        const nextId = activePreviewList[nextIdx].id;
        setPreviewEntryId(nextId);
        replaceNavState({ previewEntryId: nextId });
      }
    },
    [activePreviewList, previewIndex, replaceNavState]
  );

  // Contextual Top App Bar metadata
  const activeFolderJamat = useMemo(
    () => (folderJamatSlug ? JAMATS.find((j) => j.slug === folderJamatSlug) || null : null),
    [folderJamatSlug]
  );

  const activeFolderBook = useMemo(
    () => (folderBookId ? BOOKS.find((b) => b.id === folderBookId) || null : null),
    [folderBookId]
  );

  const activeFolderJamatBooksCount = useMemo(
    () =>
      activeFolderJamat
        ? BOOKS.filter((b) => b.jamatSlug === activeFolderJamat.slug && b.years.length > 0).length
        : 0,
    [activeFolderJamat]
  );

  const activeFolderEntries = useMemo(() => {
    if (activeFolderBook) {
      return ENTRIES.filter((e) => e.bookId === activeFolderBook.id).sort(
        (a, b) => Number(b.year) - Number(a.year)
      );
    }
    if (activeFolderJamat) {
      return ENTRIES.filter((e) => e.jamatSlug === activeFolderJamat.slug);
    }
    return [];
  }, [activeFolderBook, activeFolderJamat]);

  const bankSheetBook = bankBook ? BOOKS.find((b) => b.id === bankBook) : undefined;

  let headerTitle: string | null = null;
  let headerSubtitle: string | null = null;
  let headerShowBack = false;
  let headerFolderZipLabel: string | null = null;
  let headerOnFolderZip: (() => void) | null = null;

  if (activeTab === 'home') {
    if (activeFolderJamat && activeFolderBook) {
      headerTitle = activeFolderBook.name;
      headerSubtitle = activeFolderJamat.name;
      headerShowBack = true;
      if (activeFolderEntries.length > 0) {
        headerFolderZipLabel = 'কিতাবের ZIP';
        headerOnFolderZip = () =>
          startZipDownload(
            activeFolderEntries,
            `${activeFolderBook.name}-${activeFolderJamat.name}.zip`,
            `${activeFolderBook.name} — সব প্রশ্ন (ZIP)`
          );
      }
    } else if (activeFolderJamat) {
      headerTitle = activeFolderJamat.name;
      headerSubtitle =
        activeFolderEntries.length > 0
          ? `${toBn(activeFolderJamatBooksCount)}টি কিতাব · ${toBn(activeFolderEntries.length)}টি প্রশ্ন`
          : 'আলাদা প্রশ্নপত্র নেই';
      headerShowBack = true;
      if (activeFolderEntries.length > 0) {
        headerFolderZipLabel = 'জামাতের ZIP';
        headerOnFolderZip = () =>
          startZipDownload(
            activeFolderEntries,
            `${activeFolderJamat.name}-সকল-প্রশ্ন.zip`,
            `${activeFolderJamat.name} — সকল প্রশ্ন (ZIP)`
          );
      }
    }
  } else if (activeTab === 'all') {
    headerTitle = 'সব প্রশ্ন';
  } else if (activeTab === 'bank') {
    headerTitle = 'প্রশ্ন বানান';
  } else if (activeTab === 'downloads') {
    headerTitle = 'ডাউনলোড';
  } else if (activeTab === 'about') {
    headerTitle = 'পরিচিতি';
  }

  const renderFilterControls = () => (
    <div className="space-y-5">
      <div className="space-y-2 lg:hidden">
        <p className="text-xs font-semibold text-[var(--ink-muted)]">সাজানো ও দেখার ধরন</p>
        <select
          aria-label="সাজানোর ক্রম"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
        >
          <option value="year-desc">সর্বশেষ সাল প্রথম</option>
          <option value="year-asc">পুরোনো সাল প্রথম</option>
          <option value="book-asc">কিতাব অনুযায়ী</option>
        </select>
        <div role="group" aria-label="ভিউ মোড" className="grid grid-cols-2 gap-2">
          {(['cards', 'list'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={viewMode === value}
              onClick={() => setViewMode(value)}
              className={`min-h-[44px] rounded-lg border text-sm font-semibold ${
                viewMode === value
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] text-[var(--ink-secondary)]'
              }`}
            >
              {value === 'cards' ? 'কার্ড' : 'তালিকা'}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[var(--ink-muted)]">জামাত</h3>
          {selectedJamat !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedJamat('all')}
              className="cursor-pointer text-xs text-[var(--accent)] hover:underline"
            >
              সব
            </button>
          )}
        </div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSelectedJamat('all')}
            className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
              selectedJamat === 'all'
                ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
            }`}
          >
            <span>সকল জামাত</span>
            <span className="font-mono text-xs tabular-nums">{toBn(ENTRIES.length)}</span>
          </button>
          {JAMATS.map((jamat) => (
            <button
              key={jamat.slug}
              type="button"
              onClick={() => setSelectedJamat(jamat.slug)}
              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedJamat === jamat.slug
                  ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
              }`}
            >
              <span className="truncate">{jamat.shortName}</span>
              <span className="font-mono text-xs tabular-nums">{toBn(jamat.entryCount)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--border)] pt-4">
        <label
          htmlFor="book-filter-select"
          className="mb-2 block text-xs font-semibold text-[var(--ink-muted)]"
        >
          কিতাব
        </label>
        <select
          id="book-filter-select"
          value={selectedBookId}
          onChange={(e) => setSelectedBookId(e.target.value)}
          className="h-10 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
        >
          <option value="all">সব কিতাব ({toBn(availableBooks.length)})</option>
          {availableBooks.map((book) => (
            <option key={book.id} value={book.id}>
              {book.name} ({book.years.length})
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[var(--border)] pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[var(--ink-muted)]">
            বছর ({selectedYears.size > 0 ? `${toBn(selectedYears.size)}টি` : 'সব'})
          </h3>
          {selectedYears.size > 0 && (
            <button
              type="button"
              onClick={() => setSelectedYears(new Set())}
              className="cursor-pointer text-xs text-[var(--accent)] hover:underline"
            >
              মুছুন
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {ALL_YEARS.map((year) => {
            const active = selectedYears.has(year);
            return (
              <button
                key={year}
                type="button"
                onClick={() => toggleYear(year)}
                className={`min-h-[40px] cursor-pointer rounded-md border font-mono text-xs tabular-nums transition-colors sm:min-h-[34px] ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-contrast)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                }`}
              >
                {toBn(year)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--border)] pt-4">
        <button
          type="button"
          onClick={() => setShowBookmarksOnly((prev) => !prev)}
          className={`flex h-10 w-full cursor-pointer items-center justify-between rounded-lg border px-3 text-sm font-medium transition-colors ${
            showBookmarksOnly
              ? 'border-[var(--bronze)] bg-[var(--surface-subtle)] text-[var(--bronze)]'
              : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Bookmark className="h-4 w-4" fill={showBookmarksOnly ? 'currentColor' : 'none'} />
            <span>শুধু বুকমার্ক</span>
          </span>
          <span className="font-mono text-xs tabular-nums">{toBn(bookmarks.size)}</span>
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-2.5 flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>সব ফিল্টার মুছুন</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[var(--canvas)] text-[var(--ink)]">
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        title={headerTitle}
        subtitle={headerSubtitle}
        showBack={headerShowBack}
        onBack={handleHeaderBack}
        folderZipLabel={headerFolderZipLabel}
        onFolderZip={headerOnFolderZip}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        onOpenSearch={handleOpenSearch}
        onCloseSearch={handleCloseSearch}
        onSearchChange={setSearchQuery}
        onLogoClick={handleLogoClick}
      />

      <main className={selectedIds.size > 0 ? 'pb-36' : 'pb-24'}>
        <div key={viewKey} className={navAnimClass}>
        {isSearching ? (
          /* Global Search Results View */
          <section aria-labelledby="search-results-heading" className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-strong)] pb-3">
              <div>
                <h1 id="search-results-heading" className="text-lg font-bold text-[var(--ink)] sm:text-xl">
                  “{searchQuery.trim()}” এর ফলাফল
                </h1>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                  {toBn(searchResults.length)}টি প্রশ্ন পাওয়া গেছে
                </p>
              </div>
              <div className="flex items-center gap-2">
                {searchResults.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleSelectionMode}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                        isSelecting
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {isSelecting ? 'সম্পন্ন' : 'সিলেক্ট করে ডাউনলোড'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startZipDownload(
                          searchResults,
                          'মাখযানুল-আসইলাহ-অনুসন্ধান.zip',
                          `অনুসন্ধানের ${toBn(searchResults.length)}টি প্রশ্ন (ZIP)`
                        )
                      }
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>সব ZIP</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleCloseSearch}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>ফিরুন</span>
                </button>
              </div>
            </div>

            {searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <BookOpen className="mb-3 h-8 w-8 text-[var(--ink-muted)]" />
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  কোনো প্রশ্ন পাওয়া যায়নি
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  অন্য কিতাবের নাম, জামাত বা সাল লিখে চেষ্টা করুন।
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {chunkItems(searchResults, 8).map((chunk, chunkIndex) => (
                  <Fragment key={`search-chunk-${chunkIndex}`}>
                    <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
                      {chunk.map((entry) => {
                        const selected = selectedIds.has(entry.id);
                        const bookmarked = bookmarks.has(entry.id);
                        return (
                          <li
                            key={entry.id}
                            className={`transition-colors ${
                              selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-subtle)]/45'
                            }`}
                          >
                            {isSelecting ? (
                              <label className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 py-2.5 sm:px-2">
                                <span className="flex min-w-0 items-center gap-3">
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => toggleSelectEntry(entry.id)}
                                    className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-2">
                                      <span className="truncate text-sm font-semibold text-[var(--ink)] sm:text-base">
                                        {entry.bookName}
                                      </span>
                                      <span className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                                        {toBn(entry.year)}
                                      </span>
                                      {bookmarked && (
                                        <Bookmark
                                          className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                          fill="currentColor"
                                          aria-label="বুকমার্ক করা"
                                        />
                                      )}
                                    </div>
                                    <p className="truncate text-xs text-[var(--ink-muted)]">
                                      {entry.jamatName}
                                    </p>
                                  </div>
                                </span>
                                <span className="shrink-0 text-xs text-[var(--ink-muted)]">
                                  {selected ? 'বাছাইকৃত' : 'বাছাই'}
                                </span>
                              </label>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenPreview(entry.id, 'pdf')}
                                className="group flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left sm:px-2"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2">
                                    <span className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-base">
                                      {entry.bookName}
                                    </span>
                                    <span className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                                      {toBn(entry.year)}
                                    </span>
                                    {bookmarked && (
                                      <Bookmark
                                        className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                        fill="currentColor"
                                        aria-label="বুকমার্ক করা"
                                      />
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                                    {entry.jamatName}
                                    {entry.arabicName ? (
                                      <>
                                        {' '}
                                        ·{' '}
                                        <span className="font-arabic text-[14px] leading-[1.7] text-[var(--ink-secondary)]" dir="rtl">
                                          {entry.arabicName}
                                        </span>
                                      </>
                                    ) : null}
                                  </p>
                                </div>
                                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    {shouldShowBannerAfterChunk(chunkIndex, chunk.length, searchResults.length, 8) && (
                      <AppBannerCarousel
                        slotIndex={chunkIndex}
                        onSelectApp={handleOpenAppBanner}
                        className="py-1"
                      />
                    )}
                  </Fragment>
                ))}
              </div>
            )}
          </section>
        ) : activeTab === 'home' ? (
          /* Default Home Tab: Folder-First View (Jamat -> Book -> Year) */
          <FolderBrowser
            selectedJamatSlug={folderJamatSlug}
            selectedBookId={folderBookId}
            onSelectJamat={handleOpenJamat}
            onSelectBook={handleOpenBook}
            bookmarks={bookmarks}
            selectedIds={selectedIds}
            selectionMode={isSelecting}
            onToggleSelectionMode={handleToggleSelectionMode}
            onToggleSelectEntry={toggleSelectEntry}
            onToggleSelectGroup={toggleSelectGroup}
            onPreviewEntry={handleOpenPreview}
            onOpenSubmitModal={handleOpenSubmitModal}
            onOpenAppBanner={handleOpenAppBanner}
            onNotify={showToast}
            onOpenQuestionBank={() => handleOpenQuestionBank(folderBookId)}
            lastViewedId={lastViewedId}
            onShowBookmarks={() => {
              resetAllFilters();
              setShowBookmarksOnly(true);
              handleSelectTab('all');
            }}
          />
        ) : activeTab === 'bank' ? (
          <QuestionBankView onSelectBook={handleOpenQuestionBank} />
        ) : activeTab === 'downloads' ? (
          /* Dedicated Downloads Tab */
          <DownloadsView
            bookmarks={bookmarks}
            onZipDownload={startZipDownload}
            onGoToAllQuestions={() => handleSelectTab('all')}
            onOpenAppBanner={handleOpenAppBanner}
            onOpenSubmitModal={handleOpenSubmitModal}
            onNotify={showToast}
          />
        ) : activeTab === 'about' ? (
          /* Dedicated About Tab */
          <AboutView
            onOpenAppBanner={handleOpenAppBanner}
            onOpenSubmitModal={handleOpenSubmitModal}
          />
        ) : (
          /* Enhanced "All Questions" Library Tab — Open editorial hairline layout */
          <section aria-labelledby="all-questions-heading" className="mx-auto max-w-6xl px-4 py-3 sm:px-6 sm:py-5">
            <h1 id="all-questions-heading" className="sr-only">
              সব প্রশ্ন — {toBn(filteredEntries.length)}টি প্রশ্ন, {toBn(groupedByBook.length)}টি কিতাব
            </h1>

            {/* Clean horizontal Jamat tabs */}
            <div
              role="tablist"
              aria-label="জামাত অনুযায়ী ফিল্টার"
              className="-mx-4 mb-4 flex items-center gap-1 overflow-x-auto border-b border-[var(--border)] px-4 sm:mx-0 sm:mb-5 sm:px-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedJamat === 'all'}
                onClick={() => setSelectedJamat('all')}
                className={`min-h-[44px] shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 text-sm transition-colors ${
                  selectedJamat === 'all'
                    ? 'border-[var(--accent)] font-semibold text-[var(--accent)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                সব <span className="ml-1 font-mono text-xs text-[var(--ink-muted)] tabular-nums">{toBn(ENTRIES.length)}</span>
              </button>
              {JAMATS.map((jamat) => {
                const active = selectedJamat === jamat.slug;
                return (
                  <button
                    key={jamat.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedJamat(jamat.slug)}
                    className={`min-h-[44px] shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 text-sm transition-colors ${
                      active
                        ? 'border-[var(--accent)] font-semibold text-[var(--accent)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {jamat.shortName}{' '}
                    <span className="ml-1 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                      {toBn(jamat.entryCount)}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeJamatMeta?.note && (
              <div className="mb-4 flex items-start gap-2.5 border-b border-[var(--border)] pb-3 text-sm text-[var(--ink-secondary)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bronze)]" />
                <span>
                  <strong className="font-semibold text-[var(--ink)]">{activeJamatMeta.name}:</strong>{' '}
                  {activeJamatMeta.note}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[224px_1fr]">
              {/* Desktop Open Filter Rail */}
              <aside
                aria-label="ফিল্টার"
                className="hidden self-start border-r border-[var(--border)] pr-6 lg:sticky lg:top-[72px] lg:block"
              >
                {renderFilterControls()}
              </aside>

              {/* Right Workspace */}
              <div className="min-w-0">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenMobileFilter}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] active:scale-95 lg:hidden"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>ফিল্টার</span>
                    </button>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        aria-label="ফিল্টার মুছুন"
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] lg:hidden"
                      >
                        <span>{showBookmarksOnly ? 'শুধু বুকমার্ক' : 'ফিল্টার চালু'}</span>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <select
                      aria-label="সাজানোর ক্রম"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="hidden lg:block min-h-[44px] cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)] sm:min-h-[38px]"
                    >
                      <option value="year-desc">সর্বশেষ সাল প্রথম</option>
                      <option value="year-asc">পুরোনো সাল প্রথম</option>
                      <option value="book-asc">কিতাব অনুযায়ী</option>
                    </select>
                    <span className="hidden font-mono text-xs text-[var(--ink-muted)] tabular-nums sm:inline">
                      {toBn(filteredEntries.length)}টি প্রশ্ন
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div
                      role="group"
                      aria-label="ভিউ মোড"
                      className="hidden lg:inline-flex rounded-lg bg-[var(--surface-subtle)] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('cards')}
                        aria-label="কিতাব কার্ড ভিউ"
                        aria-pressed={viewMode === 'cards'}
                        className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors sm:min-h-[34px] ${
                          viewMode === 'cards'
                            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">কার্ড</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        aria-label="তালিকা ভিউ"
                        aria-pressed={viewMode === 'list'}
                        className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors sm:min-h-[34px] ${
                          viewMode === 'list'
                            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <List className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">তালিকা</span>
                      </button>
                    </div>

                    {filteredEntries.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleToggleSelectionMode}
                          className={`inline-flex min-h-[40px] cursor-pointer items-center whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors sm:min-h-[36px] ${
                            isSelecting
                              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {isSelecting ? 'সম্পন্ন' : 'সিলেক্ট করে ডাউনলোড'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startZipDownload(
                              filteredEntries,
                              'মাখযানুল-আসইলাহ-ফিল্টারকৃত-প্রশ্ন.zip',
                              `বর্তমান তালিকার ${toBn(filteredEntries.length)}টি প্রশ্ন (ZIP)`
                            )
                          }
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-[36px]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">তালিকা ZIP</span>
                          <span className="sm:hidden">ZIP</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {filteredEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                    <BookOpen className="mb-3 h-8 w-8 text-[var(--ink-muted)]" />
                    <h2 className="text-base font-semibold text-[var(--ink)]">
                      {activeJamatMeta?.entryCount === 0
                        ? `${activeJamatMeta.name}-এ আলাদা প্রশ্নপত্র নেই`
                        : showBookmarksOnly && bookmarks.size === 0
                          ? 'এখনো কোনো প্রশ্ন বুকমার্ক করা হয়নি'
                          : 'এই ফিল্টারে কোনো প্রশ্ন পাওয়া যায়নি'}
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-[var(--ink-muted)]">
                      {activeJamatMeta?.note
                        ? activeJamatMeta.note
                        : showBookmarksOnly && bookmarks.size === 0
                          ? 'যেকোনো প্রশ্ন খুলে উপরের বুকমার্ক আইকনে চাপুন।'
                          : 'ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।'}
                    </p>
                    {activeJamatMeta?.slug === 'daura' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedJamat('hiea')}
                        className="mt-5 inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                      >
                        <span>হাইআতুল উলয়া দেখুন</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="mt-5 inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>ফিল্টার মুছুন</span>
                        </button>
                      )
                    )}
                  </div>
                ) : viewMode === 'cards' ? (
                  <div className="space-y-6">
                    {chunkItems(groupedByBook, 8).map((chunk, chunkIndex) => (
                      <Fragment key={`cards-chunk-${chunkIndex}`}>
                        <div className="grid grid-cols-1 gap-x-8 gap-y-8 md:grid-cols-2">
                          {chunk.map((group) => {
                            const groupAllSelected = group.entries.every((e) => selectedIds.has(e.id));
                            return (
                              <article key={group.bookId} className="flex flex-col">
                                <div className="flex items-start justify-between gap-3 border-b border-[var(--border-strong)] pb-2.5">
                                  <div className="min-w-0">
                                    <p className="text-xs text-[var(--ink-muted)]">
                                      {group.jamatName} ·{' '}
                                      <span className="font-mono tabular-nums">{toBn(group.entries.length)}টি</span>
                                    </p>
                                    <h2 className="mt-0.5 text-base font-bold text-[var(--ink)]">
                                      {group.bookName}
                                    </h2>
                                    {group.arabicName && (
                                      <p
                                        className="font-arabic mt-0.5 py-0.5 text-[16px] leading-[1.75] text-[var(--accent)]"
                                        dir="rtl"
                                      >
                                        <span className="block text-left">{group.arabicName}</span>
                                      </p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      startZipDownload(
                                        group.entries,
                                        `${group.bookName}-${group.jamatName}.zip`,
                                        `${group.bookName} — সব প্রশ্ন (ZIP)`
                                      )
                                    }
                                    className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>ZIP</span>
                                  </button>
                                </div>

                                {isSelecting && (
                                  <div className="flex items-center justify-between border-b border-[var(--border)] py-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                                    <button
                                      type="button"
                                      onClick={() => toggleSelectGroup(group.entries)}
                                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 hover:text-[var(--ink)]"
                                    >
                                      <span
                                        className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                                          groupAllSelected
                                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                            : 'border-[var(--border-strong)] bg-[var(--surface)]'
                                        }`}
                                      >
                                        {groupAllSelected && <Check className="h-2.5 w-2.5" />}
                                      </span>
                                      <span>{groupAllSelected ? 'সব বাতিল' : 'সবগুলো নিন'}</span>
                                    </button>
                                  </div>
                                )}

                                <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
                                  {group.entries.map((entry) => {
                                    const selected = selectedIds.has(entry.id);
                                    const bookmarked = bookmarks.has(entry.id);
                                    return (
                                      <li
                                        key={entry.id}
                                        className={`transition-colors ${
                                          selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-subtle)]/45'
                                        }`}
                                      >
                                        {isSelecting ? (
                                          <label className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 px-1">
                                            <span className="flex min-w-0 items-center gap-2.5">
                                              <input
                                                type="checkbox"
                                                checked={selected}
                                                onChange={() => toggleSelectEntry(entry.id)}
                                                className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                                              />
                                              <span className="font-mono text-sm font-semibold text-[var(--ink)] tabular-nums">
                                                {toBn(entry.year)}
                                              </span>
                                              {bookmarked && (
                                                <Bookmark
                                                  className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                                  fill="currentColor"
                                                  aria-label="বুকমার্ক করা"
                                                />
                                              )}
                                            </span>
                                            <span className="text-xs text-[var(--ink-muted)]">
                                              {selected ? 'বাছাইকৃত' : 'বাছাই'}
                                            </span>
                                          </label>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenPreview(entry.id, 'pdf')}
                                            className="group flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 px-1 text-left"
                                          >
                                            <span className="flex min-w-0 items-center gap-2">
                                              <span className="font-mono text-[15px] font-semibold text-[var(--ink)] tabular-nums group-hover:text-[var(--accent)]">
                                                {toBn(entry.year)}
                                              </span>
                                              {bookmarked && (
                                                <Bookmark
                                                  className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                                  fill="currentColor"
                                                  aria-label="বুকমার্ক করা"
                                                />
                                              )}
                                            </span>
                                            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                                          </button>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              </article>
                            );
                          })}
                        </div>

                        {shouldShowBannerAfterChunk(chunkIndex, chunk.length, groupedByBook.length, 8) && (
                          <AppBannerCarousel
                            slotIndex={chunkIndex}
                            onSelectApp={handleOpenAppBanner}
                            className="py-1"
                          />
                        )}
                      </Fragment>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chunkItems(filteredEntries, 8).map((chunk, chunkIndex) => (
                      <Fragment key={`list-chunk-${chunkIndex}`}>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-sm">
                            {chunkIndex === 0 && (
                              <thead className="border-b border-[var(--border-strong)] text-xs font-semibold text-[var(--ink-muted)]">
                                <tr>
                                  {isSelecting && (
                                    <th className="w-10 px-2 py-2.5">
                                      <input
                                        type="checkbox"
                                        checked={allFilteredSelected}
                                        onChange={toggleSelectAllFiltered}
                                        aria-label="সবগুলো প্রশ্ন বাছাই করুন"
                                        className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                                      />
                                    </th>
                                  )}
                                  <th className="px-2 py-2.5">কিতাব ও জামাত</th>
                                  <th className="px-3 py-2.5 text-right">সাল</th>
                                  <th className="w-8 px-1 py-2.5" aria-label="খুলুন" />
                                </tr>
                              </thead>
                            )}
                            <tbody className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
                              {chunk.map((entry) => {
                                const selected = selectedIds.has(entry.id);
                                const bookmarked = bookmarks.has(entry.id);
                                return (
                                  <tr
                                    key={entry.id}
                                    onClick={() =>
                                      isSelecting
                                        ? toggleSelectEntry(entry.id)
                                        : handleOpenPreview(entry.id, 'pdf')
                                    }
                                    className={`group cursor-pointer transition-colors ${
                                      selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-subtle)]/45'
                                    }`}
                                  >
                                    {isSelecting && (
                                      <td className="w-10 px-2 py-2.5" onClick={(e) => e.stopPropagation()}>
                                        <input
                                          type="checkbox"
                                          checked={selected}
                                          onChange={() => toggleSelectEntry(entry.id)}
                                          aria-label={`${entry.bookName} ${toBn(entry.year)} বাছাই`}
                                          className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                                        />
                                      </td>
                                    )}
                                    <td className="px-2 py-2.5">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (isSelecting) {
                                            toggleSelectEntry(entry.id);
                                          } else {
                                            handleOpenPreview(entry.id, 'pdf');
                                          }
                                        }}
                                        className="block min-h-[44px] w-full cursor-pointer text-left"
                                      >
                                        <div className="flex items-center gap-1.5 font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                                          <span>{entry.bookName}</span>
                                          {bookmarked && (
                                            <Bookmark
                                              className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                              fill="currentColor"
                                              aria-label="বুকমার্ক করা"
                                            />
                                          )}
                                        </div>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                                          <span>{entry.jamatName}</span>
                                          {entry.arabicName && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="font-arabic text-[14px] leading-[1.7] text-[var(--ink-secondary)]" dir="rtl">
                                                {entry.arabicName}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </button>
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold text-[var(--ink)] tabular-nums group-hover:text-[var(--accent)]">
                                      {toBn(entry.year)}
                                    </td>
                                    <td className="w-8 px-1 py-2.5 text-right">
                                      <ChevronRight className="inline-block h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {shouldShowBannerAfterChunk(chunkIndex, chunk.length, filteredEntries.length, 8) && (
                          <AppBannerCarousel
                            slotIndex={chunkIndex}
                            onSelectApp={handleOpenAppBanner}
                            className="py-1"
                          />
                        )}
                      </Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
        </div>
      </main>

      {/* Fixed 4-Tab Material/iOS Bottom App Bar */}
      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Automatic Install Prompt Banner (suppressed when busy or dismissed) */}
      <InstallPromptBanner
        suppressed={
          selectedIds.size > 0 ||
          searchOpen ||
          Boolean(previewEntryId) ||
          appsModalOpen ||
          submitModalOpen ||
          mobileFilterOpen ||
          Boolean(bankBook) ||
          Boolean(zipState) ||
          Boolean(toast) ||
          !isOnline
        }
      />

      {/* Mobile Filter Draggable Bottom Sheet */}
      <BottomSheet
        isOpen={mobileFilterOpen}
        onClose={handleCloseMobileFilter}
        ariaLabel="ফিল্টার মেনু"
        zIndexClass="z-50"
        maxWidthClass="max-w-lg"
        maxHeightClass="max-h-[85dvh]"
        wrapperClassName="lg:hidden"
        bodyClassName="p-5"
        header={
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 pb-3 pt-1">
            <h2 className="text-base font-bold text-[var(--ink)]">ফিল্টার করুন</h2>
            <button
              type="button"
              onClick={handleCloseMobileFilter}
              aria-label="ফিল্টার বন্ধ করুন"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        }
        footer={
          <div className="border-t border-[var(--border)] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            <button
              type="button"
              onClick={handleCloseMobileFilter}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-contrast)] active:scale-[0.99]"
            >
              ফলাফল দেখুন ({toBn(filteredEntries.length)})
            </button>
          </div>
        }
      >
        {renderFilterControls()}
      </BottomSheet>

      {/* Compact Floating Selection Bar (clears h-14 BottomNav + safe-area) */}
      {selectedIds.size > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3">
          <div className="flex w-full max-w-lg items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 shadow-lg">
            <span className="text-sm font-semibold text-[var(--ink)] tabular-nums">
              {toBn(selectedIds.size)}টি নির্বাচিত
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(new Set());
                  setSelectionMode(false);
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleDownloadSelected}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ZIP ডাউনলোড</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline Notice (non-intrusive, clears BottomNav + safe-area) */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-4 z-40 flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--bronze)] shadow-md ${
            selectedIds.size > 0
              ? 'bottom-[calc(7.75rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(4rem+env(safe-area-inset-bottom))]'
          }`}
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>অফলাইন মোড</span>
        </div>
      )}

      {/* Inline Toast Notice (clears BottomNav + safe-area) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-4 right-4 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--ink)] shadow-lg sm:left-auto ${
            selectedIds.size > 0
              ? 'bottom-[calc(7.75rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(4rem+env(safe-area-inset-bottom))]'
          }`}
        >
          <AlertCircle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              toast.tone === 'warning' ? 'text-[var(--bronze)]' : 'text-[var(--accent)]'
            }`}
          />
          <div className="min-w-0 flex-1 space-y-2">
            <span className="block leading-snug">{toast.message}</span>
            {toast.action && (
              <a
                href={toast.action.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setToast(null)}
                className="inline-flex h-8 items-center rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
              >
                {toast.action.label}
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="নোটিশ বন্ধ করুন"
            className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {ENABLE_MUMTAHIN_QUESTION_BANK && bankSheetBook && (
        <QuestionBankSheet
          key={bankSheetBook.id}
          isOpen
          onClose={handleCloseQuestionBank}
          bookId={bankSheetBook.id}
          bookName={bankSheetBook.name}
        />
      )}

      {viewerNeeded.current && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--canvas)] text-sm text-[var(--ink-muted)]">
              প্রশ্নপত্র খোলা হচ্ছে...
            </div>
          }
        >
          <PdfPreviewModal
            entry={previewEntry}
            initialMode={previewMode}
            onClose={handleClosePreview}
            onNavigate={handlePreviewNavigate}
            canPrev={previewIndex > 0}
            canNext={previewIndex >= 0 && previewIndex < activePreviewList.length - 1}
            isBookmarked={previewEntry ? bookmarks.has(previewEntry.id) : false}
            onToggleBookmark={toggleBookmark}
            isSelected={previewEntry ? selectedIds.has(previewEntry.id) : false}
            onToggleSelect={toggleSelectEntry}
            onOpenInMumtahin={handleOpenInMumtahin}
            openingMumtahinEntryId={openingMumtahinEntryId}
          />
        </Suspense>
      )}

      <InAppBrowserGuide />

      <ZipProgressModal
        state={zipState}
        onCancel={handleCancelZip}
        onClose={() => setZipState(null)}
      />

      <AppsShowcaseModal
        isOpen={appsModalOpen}
        initialAppId={appsInitialAppId}
        onClose={handleCloseAppsModal}
      />

      <SubmitQuestionModal
        isOpen={submitModalOpen}
        onClose={handleCloseSubmitModal}
        presetBookId={submitBookId}
      />
    </div>
  );
}
