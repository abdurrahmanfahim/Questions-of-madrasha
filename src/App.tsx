import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  MoreVertical,
  Loader2,
} from 'lucide-react';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  JAMATS,
  BOOKS,
  ENTRIES,
  ALL_YEARS,
  type QuestionEntry,
} from './data/catalog';
import {
  downloadEntriesAsZip,
  downloadSinglePdf,
  type ZipProgressState,
} from './utils/zipDownloader';
import { Header } from './components/Header';
import { BottomNav, type AppTab } from './components/BottomNav';
import { FolderBrowser } from './components/FolderBrowser';
import { DownloadsView } from './components/DownloadsView';
import { AboutView } from './components/AboutView';
import { PdfPreviewModal, type PreviewMode } from './components/PdfPreviewModal';
import { ZipProgressModal } from './components/ZipProgressModal';
import { AppsPromoStrip } from './components/AppsPromoStrip';
import { AppsShowcaseModal } from './components/AppsShowcaseModal';
import { InstallPromptBanner } from './components/PWAInstallButton';
import { SubmitQuestionModal } from './components/SubmitQuestionModal';
import { BottomSheet } from './components/BottomSheet';
import { MumtahinButton } from './components/MumtahinButton';
import { QuestionActionSheet } from './components/QuestionActionSheet';
import {
  canOpenInMumtahin,
  getMumtahinJsonPath,
  openInMumtahin,
} from './utils/mumtahinHandoff';
import { downloadEntryMarkdown } from './utils/markdownDownloader';

const THEME_STORAGE_KEY = 'makhzanul-theme';
const BOOKMARKS_STORAGE_KEY = 'makhzanul-bookmarks';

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
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [folderJamatSlug, setFolderJamatSlug] = useState<string | null>(null);
  const [folderBookId, setFolderBookId] = useState<string | null>(null);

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
  const [actionSheetEntry, setActionSheetEntry] = useState<QuestionEntry | null>(null);
  const [previewEntryId, setPreviewEntryId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('pdf');
  const [appsModalOpen, setAppsModalOpen] = useState<boolean>(false);
  const [submitModalOpen, setSubmitModalOpen] = useState<boolean>(false);
  const [downloadingEntryId, setDownloadingEntryId] = useState<string | null>(null);
  const [downloadingMdEntryId, setDownloadingMdEntryId] = useState<string | null>(null);
  const [openingMumtahinEntryId, setOpeningMumtahinEntryId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'warning';
    action?: { label: string; href: string };
  } | null>(null);

  const [zipState, setZipState] = useState<ZipProgressState | null>(null);
  const zipAbortRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const scrollMapRef = useRef<Map<string, number>>(new Map());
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
        window.history.pushState(snap, '');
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
        window.history.replaceState(snap, '');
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
    const initialSnap: NavSnapshot = {
      __makhzanNav: true,
      tab: 'home',
      jamat: null,
      book: null,
      searchOpen: false,
      previewEntryId: null,
      appsOpen: false,
      submitOpen: false,
      filterOpen: false,
      depth: 0,
    };
    try {
      window.history.replaceState(initialSnap, '');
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
        return;
      }

      const prevKey = currentViewKeyRef.current;
      scrollMapRef.current.set(prevKey, window.scrollY);

      const raw = event.state;
      const snap: NavSnapshot = isNavSnapshot(raw) ? raw : initialSnap;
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
  }, [restoreScrollForKey]);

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
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ENTRIES.filter((entry) => {
      const haystack = `${entry.bookName} ${entry.arabicName} ${entry.jamatName} ${entry.year} ${entry.fileName}`.toLowerCase();
      return haystack.includes(q);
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
    if (activeTab === 'home' && folderBookId) {
      return ENTRIES.filter((e) => e.bookId === folderBookId).sort(
        (a, b) => Number(b.year) - Number(a.year)
      );
    }
    return filteredEntries;
  }, [isSearching, searchResults, activeTab, folderBookId, filteredEntries]);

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

  const handleOpenAppsModal = () => {
    if (appsModalOpen) return;
    pushNavState({ appsOpen: true });
  };

  const handleCloseAppsModal = () => {
    const canPop = appsModalOpen && !submitModalOpen;
    popOrReplaceClose({ appsOpen: false }, canPop);
  };

  const handleOpenSubmitModal = () => {
    if (submitModalOpen) return;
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

  const startZipDownload = useCallback(
    async (entries: QuestionEntry[], fileName: string, title: string) => {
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

  const handleSingleDownload = async (entry: QuestionEntry) => {
    setDownloadingEntryId(entry.id);
    const result = await downloadSinglePdf(entry);
    setDownloadingEntryId(null);
    if (result === 'missing') {
      showToast(
        `"${entry.fileName}" এখনো public ফোল্ডারে আপলোড করা হয়নি। প্রিভিউতে ফোল্ডার ঠিকানা দেখুন।`,
        'warning'
      );
    } else {
      showToast(`"${entry.fileName}" ডাউনলোড শুরু হয়েছে।`, 'info');
    }
  };

  const handleSingleMdDownload = async (entry: QuestionEntry) => {
    setDownloadingMdEntryId(entry.id);
    const result = await downloadEntryMarkdown(entry);
    setDownloadingMdEntryId(null);
    if (result === 'missing') {
      showToast('এই প্রশ্নটির মার্কডাউন (.md) ফাইল পাওয়া যায়নি।', 'warning');
    } else {
      showToast(`"${entry.bookName} - ${entry.year}.md" ডাউনলোড শুরু হয়েছে।`, 'info');
    }
  };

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
      `নির্বাচিত ${entries.length}টি প্রশ্ন (ZIP)`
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
          ? `${activeFolderJamatBooksCount}টি কিতাব · ${activeFolderEntries.length}টি প্রশ্ন`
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
  } else if (activeTab === 'downloads') {
    headerTitle = 'ডাউনলোড';
  } else if (activeTab === 'about') {
    headerTitle = 'পরিচিতি';
  }

  const renderFilterControls = () => (
    <div className="space-y-5">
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
            <span className="font-mono text-xs tabular-nums">{ENTRIES.length}</span>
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
              <span className="font-mono text-xs tabular-nums">{jamat.entryCount}</span>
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
          <option value="all">সব কিতাব ({availableBooks.length})</option>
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
            বছর ({selectedYears.size > 0 ? `${selectedYears.size}টি` : 'সব'})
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
                className={`h-8 cursor-pointer rounded-md border font-mono text-xs tabular-nums transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-contrast)]'
                    : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                }`}
              >
                {year}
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
          <span className="font-mono text-xs tabular-nums">{bookmarks.size}</span>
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

      <main className={selectedIds.size > 0 ? 'pb-40' : 'pb-28'}>
        <div key={viewKey} className={navAnimClass}>
        {isSearching ? (
          /* Global Search Results View */
          <section aria-labelledby="search-results-heading" className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 id="search-results-heading" className="text-lg font-bold text-[var(--ink)] sm:text-xl">
                  “{searchQuery.trim()}” এর ফলাফল
                </h1>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                  {searchResults.length}টি প্রশ্ন পাওয়া গেছে
                </p>
              </div>
              <div className="flex items-center gap-2">
                {searchResults.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleSelectionMode}
                      className={`inline-flex h-9 cursor-pointer items-center whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        isSelecting
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {isSelecting ? 'সম্পন্ন' : 'নির্বাচন'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startZipDownload(
                          searchResults,
                          'মাখযানুল-আসইলাহ-অনুসন্ধান.zip',
                          `অনুসন্ধানের ${searchResults.length}টি প্রশ্ন (ZIP)`
                        )
                      }
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>সব ZIP</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleCloseSearch}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>ফিরুন</span>
                </button>
              </div>
            </div>

            {searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
                <BookOpen className="mb-3 h-9 w-9 text-[var(--ink-muted)]" />
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  কোনো প্রশ্ন পাওয়া যায়নি
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  অন্য কিতাবের নাম, জামাত বা সাল লিখে চেষ্টা করুন।
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                {searchResults.map((entry) => {
                  const selected = selectedIds.has(entry.id);
                  const bookmarked = bookmarks.has(entry.id);
                  const busy = downloadingEntryId === entry.id;
                  return (
                    <li
                      key={entry.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors sm:px-5 ${
                        selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--canvas)]/60'
                      }`}
                    >
                      {isSelecting ? (
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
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
                                {entry.year}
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
                        </label>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(entry.id, 'pdf')}
                          className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2">
                              <span className="truncate text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-base">
                                {entry.bookName}
                              </span>
                              <span className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                                {entry.year}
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
                              {entry.arabicName ? (
                                <>
                                  {' '}
                                  ·{' '}
                                  <span className="font-arabic text-sm" dir="rtl">
                                    {entry.arabicName}
                                  </span>
                                </>
                              ) : null}
                            </p>
                          </div>
                        </button>
                      )}
                      <div className="flex shrink-0 items-center gap-1.5">
                        {canOpenInMumtahin(entry.id) && (
                          <MumtahinButton
                            variant="icon"
                            sizeClass="h-9 w-9"
                            busy={openingMumtahinEntryId === entry.id}
                            onClick={() => handleOpenInMumtahin(entry.id)}
                            ariaLabel={`${entry.bookName} ${entry.year} মুমতাহিনে তৈরি করুন`}
                          />
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSingleDownload(entry)}
                          aria-label={`${entry.bookName} ${entry.year} PDF ডাউনলোড`}
                          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          <span className="hidden sm:inline">{busy ? 'লোড...' : 'PDF'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActionSheetEntry(entry)}
                          aria-label={`${entry.bookName} ${entry.year} আরও বিকল্প`}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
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
            onToggleBookmark={toggleBookmark}
            selectedIds={selectedIds}
            selectionMode={isSelecting}
            onToggleSelectionMode={handleToggleSelectionMode}
            onToggleSelectEntry={toggleSelectEntry}
            onToggleSelectGroup={toggleSelectGroup}
            onPreviewEntry={handleOpenPreview}
            onSingleDownload={handleSingleDownload}
            downloadingEntryId={downloadingEntryId}
            onOpenActionSheet={setActionSheetEntry}
            onOpenInMumtahin={handleOpenInMumtahin}
            openingMumtahinEntryId={openingMumtahinEntryId}
            onOpenAppsModal={handleOpenAppsModal}
            onOpenSubmitModal={handleOpenSubmitModal}
            onNotify={showToast}
          />
        ) : activeTab === 'downloads' ? (
          /* Dedicated Downloads Tab */
          <DownloadsView
            bookmarks={bookmarks}
            onZipDownload={startZipDownload}
            onGoToAllQuestions={() => handleSelectTab('all')}
            onOpenAppsModal={handleOpenAppsModal}
            onOpenSubmitModal={handleOpenSubmitModal}
            onNotify={showToast}
          />
        ) : activeTab === 'about' ? (
          /* Dedicated About Tab */
          <AboutView
            onOpenAppsModal={handleOpenAppsModal}
            onOpenSubmitModal={handleOpenSubmitModal}
          />
        ) : (
          /* Enhanced "All Questions" Library Tab */
          <section aria-labelledby="all-questions-heading" className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h1 id="all-questions-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
                সব প্রশ্ন
              </h1>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                {filteredEntries.length}টি প্রশ্ন · {groupedByBook.length}টি কিতাব
              </span>
            </div>

            {/* Clean horizontal Jamat tabs */}
            <div
              role="tablist"
              aria-label="জামাত অনুযায়ী ফিল্টার"
              className="-mx-4 mb-5 flex items-center gap-1 overflow-x-auto border-b border-[var(--border)] px-4 sm:mx-0 sm:px-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedJamat === 'all'}
                onClick={() => setSelectedJamat('all')}
                className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors ${
                  selectedJamat === 'all'
                    ? 'border-[var(--accent)] font-semibold text-[var(--accent)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                সব <span className="ml-1 font-mono text-xs text-[var(--ink-muted)] tabular-nums">{ENTRIES.length}</span>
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
                    className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? 'border-[var(--accent)] font-semibold text-[var(--accent)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {jamat.shortName}{' '}
                    <span className="ml-1 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                      {jamat.entryCount}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeJamatMeta?.note && (
              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--ink-secondary)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bronze)]" />
                <span>
                  <strong className="font-semibold text-[var(--ink)]">{activeJamatMeta.name}:</strong>{' '}
                  {activeJamatMeta.note}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[232px_1fr]">
              {/* Desktop Filter Rail */}
              <aside
                aria-label="ফিল্টার"
                className="hidden self-start rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:sticky lg:top-[72px] lg:block"
              >
                {renderFilterControls()}
              </aside>

              {/* Right Workspace */}
              <div className="min-w-0">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenMobileFilter}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink)] active:scale-95 lg:hidden"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>ফিল্টার</span>
                    </button>
                    <select
                      aria-label="সাজানোর ক্রম"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="h-9 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                    >
                      <option value="year-desc">সর্বশেষ সাল প্রথম</option>
                      <option value="year-asc">পুরোনো সাল প্রথম</option>
                      <option value="book-asc">কিতাব অনুযায়ী</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <div
                      role="group"
                      aria-label="ভিউ মোড"
                      className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--canvas)] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('cards')}
                        aria-label="কিতাব কার্ড ভিউ"
                        aria-pressed={viewMode === 'cards'}
                        className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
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
                        className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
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
                          className={`inline-flex h-9 cursor-pointer items-center whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                            isSelecting
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {isSelecting ? 'সম্পন্ন' : 'নির্বাচন'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startZipDownload(
                              filteredEntries,
                              'মাখযানুল-আসইলাহ-ফিল্টারকৃত-প্রশ্ন.zip',
                              `বর্তমান তালিকার ${filteredEntries.length}টি প্রশ্ন (ZIP)`
                            )
                          }
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>তালিকা ZIP</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {filteredEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
                    <BookOpen className="mb-3 h-10 w-10 text-[var(--ink-muted)]" />
                    <h2 className="text-base font-semibold text-[var(--ink)]">
                      {activeJamatMeta?.entryCount === 0
                        ? `${activeJamatMeta.name}-এ আলাদা প্রশ্নপত্র নেই`
                        : showBookmarksOnly && bookmarks.size === 0
                          ? 'এখনো কোনো প্রশ্ন বুকমার্ক করা হয়নি'
                          : 'এই ফিল্টারে কোনো প্রশ্ন পাওয়া যায়নি'}
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-[var(--ink-muted)]">
                      {activeJamatMeta?.note
                        ? activeJamatMeta.note
                        : showBookmarksOnly && bookmarks.size === 0
                          ? 'যেকোনো প্রশ্নের আরও বিকল্প (⋯) থেকে বুকমার্কে সংরক্ষণ করুন।'
                          : 'ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।'}
                    </p>
                    {activeJamatMeta?.slug === 'daura' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedJamat('hiea')}
                        className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                      >
                        <span>হাইআতুল উলয়া দেখুন</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>ফিল্টার মুছুন</span>
                        </button>
                      )
                    )}
                  </div>
                ) : viewMode === 'cards' ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {groupedByBook.map((group) => {
                      const groupAllSelected = group.entries.every((e) => selectedIds.has(e.id));
                      return (
                        <article
                          key={group.bookId}
                          className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                        >
                          <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5">
                            <div className="min-w-0">
                              <p className="text-xs text-[var(--ink-muted)]">
                                {group.jamatName} ·{' '}
                                <span className="font-mono tabular-nums">{group.entries.length}টি</span>
                              </p>
                              <h2 className="mt-0.5 text-base font-bold text-[var(--ink)]">
                                {group.bookName}
                              </h2>
                              {group.arabicName && (
                                <p
                                  className="font-arabic mt-0.5 text-base text-[var(--accent)]"
                                  dir="rtl"
                                  style={{ textAlign: 'left' }}
                                >
                                  {group.arabicName}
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
                              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>ZIP</span>
                            </button>
                          </div>

                          {isSelecting && (
                            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)]/60 px-4 py-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                              <button
                                type="button"
                                onClick={() => toggleSelectGroup(group.entries)}
                                className="inline-flex cursor-pointer items-center gap-2 hover:text-[var(--ink)]"
                              >
                                <span
                                  className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded border ${
                                    groupAllSelected
                                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                      : 'border-[var(--border-strong)] bg-[var(--surface)]'
                                  }`}
                                >
                                  {groupAllSelected && <Check className="h-2.5 w-2.5" />}
                                </span>
                                <span>{groupAllSelected ? 'সব বাতিল' : 'সব নির্বাচন'}</span>
                              </button>
                            </div>
                          )}

                          <ul className="divide-y divide-[var(--border)]">
                            {group.entries.map((entry) => {
                              const selected = selectedIds.has(entry.id);
                              const bookmarked = bookmarks.has(entry.id);
                              const busy = downloadingEntryId === entry.id;
                              return (
                                <li
                                  key={entry.id}
                                  className={`flex min-h-[48px] items-center justify-between gap-2 px-4 py-1.5 transition-colors ${
                                    selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--canvas)]/70'
                                  }`}
                                >
                                  {isSelecting ? (
                                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1">
                                      <input
                                        type="checkbox"
                                        checked={selected}
                                        onChange={() => toggleSelectEntry(entry.id)}
                                        className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                                      />
                                      <span className="font-mono text-sm font-semibold text-[var(--ink)] tabular-nums">
                                        {entry.year}
                                      </span>
                                      {bookmarked && (
                                        <Bookmark
                                          className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                          fill="currentColor"
                                          aria-label="বুকমার্ক করা"
                                        />
                                      )}
                                    </label>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenPreview(entry.id, 'pdf')}
                                      className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-left"
                                    >
                                      <span className="font-mono text-sm font-semibold text-[var(--ink)] tabular-nums group-hover:text-[var(--accent)]">
                                        {entry.year}
                                      </span>
                                      {bookmarked && (
                                        <Bookmark
                                          className="h-3.5 w-3.5 shrink-0 text-[var(--bronze)]"
                                          fill="currentColor"
                                          aria-label="বুকমার্ক করা"
                                        />
                                      )}
                                    </button>
                                  )}

                                  <div className="flex shrink-0 items-center gap-1">
                                    {canOpenInMumtahin(entry.id) && (
                                      <MumtahinButton
                                        variant="icon"
                                        sizeClass="h-8 w-8"
                                        busy={openingMumtahinEntryId === entry.id}
                                        onClick={() => handleOpenInMumtahin(entry.id)}
                                        ariaLabel={`${entry.bookName} ${entry.year} মুমতাহিনে তৈরি করুন`}
                                      />
                                    )}
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleSingleDownload(entry)}
                                      aria-label={`${entry.bookName} ${entry.year} PDF ডাউনলোড`}
                                      className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-50"
                                    >
                                      {busy ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Download className="h-3.5 w-3.5" />
                                      )}
                                      <span className="hidden sm:inline">{busy ? '...' : 'PDF'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setActionSheetEntry(entry)}
                                      aria-label={`${entry.bookName} ${entry.year} আরও বিকল্প`}
                                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </button>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink-muted)]">
                        <tr>
                          {isSelecting && (
                            <th className="w-10 px-4 py-3">
                              <input
                                type="checkbox"
                                checked={allFilteredSelected}
                                onChange={toggleSelectAllFiltered}
                                aria-label="সব প্রশ্ন নির্বাচন করুন"
                                className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                              />
                            </th>
                          )}
                          <th className="px-4 py-3">কিতাব ও জামাত</th>
                          <th className="px-3 py-3">সাল</th>
                          <th className="px-4 py-3 text-right">বিকল্প</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {filteredEntries.map((entry) => {
                          const selected = selectedIds.has(entry.id);
                          const bookmarked = bookmarks.has(entry.id);
                          const busy = downloadingEntryId === entry.id;
                          return (
                            <tr
                              key={entry.id}
                              className={
                                selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--canvas)]/70'
                              }
                            >
                              {isSelecting && (
                                <td className="px-4 py-3">
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => toggleSelectEntry(entry.id)}
                                    aria-label={`${entry.bookName} ${entry.year} নির্বাচন`}
                                    className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                                  />
                                </td>
                              )}
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isSelecting
                                      ? toggleSelectEntry(entry.id)
                                      : handleOpenPreview(entry.id, 'pdf')
                                  }
                                  className="group block w-full cursor-pointer text-left"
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
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--ink-muted)]">
                                    <span>{entry.jamatName}</span>
                                    {entry.arabicName && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-arabic text-sm text-[var(--accent)]" dir="rtl">
                                          {entry.arabicName}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </button>
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-[var(--ink)] tabular-nums">
                                {entry.year}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1">
                                  {canOpenInMumtahin(entry.id) && (
                                    <MumtahinButton
                                      variant="icon"
                                      sizeClass="h-8 w-8"
                                      busy={openingMumtahinEntryId === entry.id}
                                      onClick={() => handleOpenInMumtahin(entry.id)}
                                      ariaLabel={`${entry.bookName} ${entry.year} মুমতাহিনে তৈরি করুন`}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleSingleDownload(entry)}
                                    aria-label={`${entry.bookName} ${entry.year} PDF ডাউনলোড`}
                                    className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-50"
                                  >
                                    {busy ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Download className="h-3.5 w-3.5" />
                                    )}
                                    <span className="hidden sm:inline">{busy ? '...' : 'PDF'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActionSheetEntry(entry)}
                                    aria-label={`${entry.bookName} ${entry.year} আরও বিকল্প`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
                                  >
                                    <MoreVertical className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <AppsPromoStrip onOpen={handleOpenAppsModal} className="mt-6" />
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
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-secondary)] active:scale-95"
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
              ফলাফল দেখুন ({filteredEntries.length})
            </button>
          </div>
        }
      >
        {renderFilterControls()}
      </BottomSheet>

      {/* Compact Floating Selection Bar (clears h-16 BottomNav + safe-area) */}
      {selectedIds.size > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3">
          <div className="flex w-full max-w-lg items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 shadow-xl">
            <span className="text-sm font-semibold text-[var(--ink)] tabular-nums">
              {selectedIds.size}টি নির্বাচিত
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(new Set());
                  setSelectionMode(false);
                }}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleDownloadSelected}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] active:scale-95"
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
              ? 'bottom-[calc(8.25rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))]'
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
              ? 'bottom-[calc(8.25rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))]'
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
            className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <QuestionActionSheet
        entry={actionSheetEntry}
        isBookmarked={actionSheetEntry ? bookmarks.has(actionSheetEntry.id) : false}
        isSelected={actionSheetEntry ? selectedIds.has(actionSheetEntry.id) : false}
        downloadingPdf={actionSheetEntry ? downloadingEntryId === actionSheetEntry.id : false}
        downloadingMd={actionSheetEntry ? downloadingMdEntryId === actionSheetEntry.id : false}
        openingMumtahin={actionSheetEntry ? openingMumtahinEntryId === actionSheetEntry.id : false}
        onClose={() => setActionSheetEntry(null)}
        onPreview={handleOpenPreview}
        onDownloadPdf={handleSingleDownload}
        onDownloadMd={handleSingleMdDownload}
        onToggleBookmark={toggleBookmark}
        onToggleSelect={toggleSelectEntry}
        onOpenInMumtahin={handleOpenInMumtahin}
      />

      <PdfPreviewModal
        entry={previewEntry}
        initialMode={previewMode}
        onClose={handleClosePreview}
        onNavigate={handlePreviewNavigate}
        canPrev={previewIndex > 0}
        canNext={previewIndex >= 0 && previewIndex < activePreviewList.length - 1}
        isBookmarked={previewEntry ? bookmarks.has(previewEntry.id) : false}
        onToggleBookmark={toggleBookmark}
        onOpenAppsModal={handleOpenAppsModal}
        onOpenInMumtahin={handleOpenInMumtahin}
        openingMumtahinEntryId={openingMumtahinEntryId}
      />

      <ZipProgressModal
        state={zipState}
        onCancel={handleCancelZip}
        onClose={() => setZipState(null)}
      />

      <AppsShowcaseModal
        isOpen={appsModalOpen}
        onClose={handleCloseAppsModal}
      />

      <SubmitQuestionModal
        isOpen={submitModalOpen}
        onClose={handleCloseSubmitModal}
      />
    </div>
  );
}
