import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { holdReload } from '../utils/reloadGuard';
import {
  X,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderTree,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { BOOKS, JAMATS } from '../data/catalog';
import { DEVELOPER_PROFILE, UPLOAD_CONFIG } from '../data/siteConfig';
import { BottomSheet } from './BottomSheet';
import { ShareSubmitButton } from './ShareSubmitButton';
import { toBn } from '../utils/bn';

const CUSTOM_VALUE = '__custom__';

// boards[1] is Al-Haiatul Ulya; every other listed jamat sits under Befaq.
const boardFor = (jamatSlug?: string) => UPLOAD_CONFIG.boards[jamatSlug === 'hiea' ? 1 : 0];

const YEAR_OPTIONS = Array.from({ length: 27 }, (_, i) => String(2026 - i)); // 2026..2000

const ALLOWED_EXT_MAP: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

function sanitizePreviewSegment(value: string): string {
  return value
    .replace(/\.\./g, '')
    .replace(/[\/\\:*?"<>|\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('Invalid file encoding'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function inferMimeType(file: File): string {
  const lowerType = (file.type || '').toLowerCase();
  if (lowerType === 'application/pdf' || lowerType === 'image/jpeg' || lowerType === 'image/png') {
    return lowerType;
  }
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  return '';
}

interface SubmitQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Fills in jamat and book when the form is opened from a book's page. */
  presetBookId?: string | null;
}

interface UploadSuccessInfo {
  savedPath: string;
  fileName: string;
}

export function SubmitQuestionModal({ isOpen, onClose, presetBookId }: SubmitQuestionModalProps) {
  const [boardChoice, setBoardChoice] = useState<string>(boardFor(JAMATS[0]?.slug));
  const [customBoard, setCustomBoard] = useState<string>('');

  const [jamatChoice, setJamatChoice] = useState<string>(JAMATS[0]?.name || CUSTOM_VALUE);
  const [customJamat, setCustomJamat] = useState<string>('');

  const [bookChoice, setBookChoice] = useState<string>(
    () => BOOKS.find((b) => b.jamatSlug === JAMATS[0]?.slug)?.name ?? CUSTOM_VALUE
  );
  const [customBook, setCustomBook] = useState<string>('');

  const [yearChoice, setYearChoice] = useState<string>('');
  const [customYear, setCustomYear] = useState<string>('');

  const [contributorName, setContributorName] = useState<string>('');
  const [contributorContact, setContributorContact] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [honeypot, setHoneypot] = useState<string>('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileMime, setFileMime] = useState<string>('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<UploadSuccessInfo | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const availableBooks = useMemo(() => {
    if (jamatChoice === CUSTOM_VALUE) return [];
    const matchedJamat = JAMATS.find((j) => j.name === jamatChoice);
    if (!matchedJamat) return [];
    return BOOKS.filter((b) => b.jamatSlug === matchedJamat.slug);
  }, [jamatChoice]);

  const changeJamat = (name: string) => {
    setJamatChoice(name);
    const jamat = JAMATS.find((j) => j.name === name);
    setBookChoice(BOOKS.find((b) => b.jamatSlug === jamat?.slug)?.name ?? CUSTOM_VALUE);
    setCustomBook('');
    if (jamat) setBoardChoice(boardFor(jamat.slug));
  };

  useEffect(() => {
    holdReload(isOpen);
    return () => holdReload(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const book = BOOKS.find((b) => b.id === presetBookId);
    const jamat = JAMATS.find((j) => j.slug === book?.jamatSlug);
    if (!book || !jamat) return;
    setBoardChoice(boardFor(jamat.slug));
    setJamatChoice(jamat.name);
    setBookChoice(book.name);
    setCustomBook('');
    setYearChoice('');
    setErrorMsg(null);
    setSuccessInfo(null);
  }, [isOpen, presetBookId]);

  // Cleanup image preview object URL
  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const clearSelectedFile = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setSelectedFile(null);
    setFileMime('');
    setImagePreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = () => {
    setCustomBoard('');
    setCustomJamat('');
    setCustomBook('');
    setCustomYear('');
    setYearChoice('');
    setContributorName('');
    setContributorContact('');
    setNotes('');
    setHoneypot('');
    clearSelectedFile();
    setErrorMsg(null);
    setSuccessInfo(null);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const mime = inferMimeType(file);
    if (!mime) {
      clearSelectedFile();
      setErrorMsg('শুধুমাত্র PDF, JPG অথবা PNG ফাইল নির্বাচন করুন।');
      return;
    }

    if (file.size === 0) {
      clearSelectedFile();
      setErrorMsg('নির্বাচিত ফাইলটি খালি। অনুগ্রহ করে সঠিক ফাইল বেছে নিন।');
      return;
    }

    if (file.size > UPLOAD_CONFIG.maxFileSizeBytes) {
      clearSelectedFile();
      setErrorMsg(`ফাইলের সাইজ সর্বোচ্চ ${UPLOAD_CONFIG.maxFileSizeMb} MB হতে পারবে।`);
      return;
    }

    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setSelectedFile(file);
    setFileMime(mime);
    setImagePreviewUrl(mime.startsWith('image/') ? URL.createObjectURL(file) : null);
  };

  const resolvedBoard = sanitizePreviewSegment(boardChoice === CUSTOM_VALUE ? customBoard : boardChoice);
  const resolvedJamat = sanitizePreviewSegment(jamatChoice === CUSTOM_VALUE ? customJamat : jamatChoice);
  const resolvedBook = sanitizePreviewSegment(bookChoice === CUSTOM_VALUE ? customBook : bookChoice);
  const resolvedYear = sanitizePreviewSegment(yearChoice === CUSTOM_VALUE ? customYear : yearChoice);
  const fileExt = ALLOWED_EXT_MAP[fileMime] || 'pdf';

  const previewPath = `${resolvedBoard || 'বোর্ড'} / ${resolvedJamat || 'জামাত'} / ${resolvedBook || 'কিতাব'} / ${resolvedYear || 'সাল'} - ${resolvedBook || 'কিতাব'}.${fileExt}`;

  const isEndpointConfigured = Boolean(UPLOAD_CONFIG.appsScriptUrl);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!resolvedBoard) {
      setErrorMsg('অনুগ্রহ করে বোর্ড নির্বাচন করুন অথবা নিজে লিখুন।');
      return;
    }
    if (!resolvedJamat) {
      setErrorMsg('অনুগ্রহ করে জামাত/শ্রেণী নির্বাচন করুন অথবা নিজে লিখুন।');
      return;
    }
    if (!resolvedBook) {
      setErrorMsg('অনুগ্রহ করে কিতাব/বিষয় নির্বাচন করুন অথবা নিজে লিখুন।');
      return;
    }
    if (!resolvedYear) {
      setErrorMsg('অনুগ্রহ করে সাল নির্বাচন করুন অথবা নিজে লিখুন।');
      return;
    }
    if (!selectedFile || !fileMime) {
      setErrorMsg('অনুগ্রহ করে একটি PDF, JPG বা PNG ফাইল নির্বাচন করুন।');
      return;
    }

    if (!isEndpointConfigured) {
      setErrorMsg(
        'সরাসরি আপলোড সুবিধাটি বর্তমানে প্রস্তুত হচ্ছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন অথবা পরিচিতি পাতা থেকে যোগাযোগ করুন।'
      );
      return;
    }

    setSubmitting(true);
    try {
      const fileBase64 = await fileToBase64(selectedFile);
      const payload = {
        board: resolvedBoard,
        jamat: resolvedJamat,
        book: resolvedBook,
        year: resolvedYear,
        mimeType: fileMime,
        fileBase64,
        contributorName: contributorName.trim(),
        contributorContact: contributorContact.trim(),
        notes: notes.trim(),
        website: honeypot,
      };

      // Use text/plain to avoid CORS preflight rejection on Google Apps Script Web Apps
      const res = await fetch(UPLOAD_CONFIG.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        savedPath?: string;
        fileName?: string;
      };

      if (!data.ok) {
        setErrorMsg(data.error || 'আপলোড সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
        return;
      }

      setSuccessInfo({
        savedPath: data.savedPath || previewPath,
        fileName: data.fileName || `${resolvedYear} - ${resolvedBook}.${fileExt}`,
      });
      clearSelectedFile();
    } catch {
      setErrorMsg('ইন্টারনেট সংযোগ বা Google Drive সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="submit-question-title"
      zIndexClass="z-[65]"
      maxWidthClass="max-w-xl"
      maxHeightClass="max-h-[92dvh]"
      disableDismiss={submitting}
      header={
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 pb-3 pt-1 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2
              id="submit-question-title"
              className="text-base font-bold text-[var(--ink)] sm:text-lg"
            >
              প্রশ্নপত্র জমা দিন
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {isEndpointConfigured
                ? 'বোর্ড, জামাত, কিতাব ও সাল দিয়ে PDF বা স্পষ্ট ছবি আপলোড করুন।'
                : 'আপনার সংগ্রহের প্রশ্নপত্র দিয়ে ভান্ডার সমৃদ্ধ করুন।'}
            </p>
            <ShareSubmitButton className="-ml-3" />
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:scale-95 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      }
    >
          {successInfo ? (
            <div className="flex flex-col items-center py-6 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-[var(--ink)]">
                জাযাকাল্লাহু খাইরান! প্রশ্নটি জমা হয়েছে
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">
                আপনার পাঠানো ফাইলটি যাচাইয়ের পর মূল প্রশ্নভান্ডারে যুক্ত করা হবে।
              </p>
              <div className="mt-4 w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-4 py-3 text-left">
                <p className="text-[11px] font-semibold text-[var(--ink-muted)]">সংরক্ষিত পথ</p>
                <p className="mt-1 break-words font-mono text-xs text-[var(--ink)]">
                  {successInfo.savedPath}
                </p>
              </div>
              <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>আরেকটি প্রশ্ন দিন</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                >
                  সম্পন্ন
                </button>
              </div>
            </div>
          ) : !isEndpointConfigured ? (
            <div className="space-y-4 py-4 text-center">
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                সরাসরি আপলোড এখনো চালু হয়নি। প্রশ্নপত্রের PDF বা স্পষ্ট ছবি হোয়াটসঅ্যাপে পাঠিয়ে দিন, সাথে বোর্ড, জামাত, কিতাব ও সাল লিখবেন।
              </p>
              <a
                href={`${DEVELOPER_PROFILE.licensePhone.whatsappHref}?text=${encodeURIComponent('প্রশ্নপত্র জমা দিতে চাই।\nবোর্ড:\nজামাত:\nকিতাব:\nসাল:')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
              >
                হোয়াটসঅ্যাপে পাঠান
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Honeypot field against bots */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="sq-website">Website</label>
                <input
                  id="sq-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* Board */}
              <div>
                <label htmlFor="sq-board" className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                  বোর্ড <span className="text-[var(--danger)]">*</span>
                </label>
                <select
                  id="sq-board"
                  value={boardChoice}
                  onChange={(e) => setBoardChoice(e.target.value)}
                  className="h-11 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                >
                  {UPLOAD_CONFIG.boards.map((board) => (
                    <option key={board} value={board}>
                      {board}
                    </option>
                  ))}
                  <option value={CUSTOM_VALUE}>নিজে লিখুন...</option>
                </select>
                {boardChoice === CUSTOM_VALUE && (
                  <input
                    type="text"
                    value={customBoard}
                    onChange={(e) => setCustomBoard(e.target.value)}
                    placeholder="বোর্ড বা মাদ্রাসার নাম লিখুন"
                    className="mt-2 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                  />
                )}
              </div>

              {/* Jamat + Year */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
                <div>
                  <label htmlFor="sq-jamat" className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                    জামাত / শ্রেণী <span className="text-[var(--danger)]">*</span>
                  </label>
                  <select
                    id="sq-jamat"
                    value={jamatChoice}
                    onChange={(e) => changeJamat(e.target.value)}
                    className="h-11 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  >
                    {JAMATS.map((jamat) => (
                      <option key={jamat.slug} value={jamat.name}>
                        {jamat.name}
                      </option>
                    ))}
                    <option value={CUSTOM_VALUE}>অন্য জামাত / নিজে লিখুন...</option>
                  </select>
                  {jamatChoice === CUSTOM_VALUE && (
                    <input
                      type="text"
                      value={customJamat}
                      onChange={(e) => setCustomJamat(e.target.value)}
                      placeholder="জামাত বা শ্রেণীর নাম লিখুন"
                      className="mt-2 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="sq-year" className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                    সাল <span className="text-[var(--danger)]">*</span>
                  </label>
                  <select
                    id="sq-year"
                    value={yearChoice}
                    onChange={(e) => setYearChoice(e.target.value)}
                    className="h-11 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 font-mono text-sm text-[var(--ink)] tabular-nums outline-none focus:border-[var(--accent)]"
                  >
                    <option value="" disabled>
                      সাল বেছে নিন
                    </option>
                    {YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {toBn(yr)}
                      </option>
                    ))}
                    <option value={CUSTOM_VALUE}>অন্য সাল...</option>
                  </select>
                  {yearChoice === CUSTOM_VALUE && (
                    <input
                      type="text"
                      inputMode="numeric"
                      value={customYear}
                      onChange={(e) => setCustomYear(e.target.value)}
                      placeholder="যেমন: 1998"
                      className="mt-2 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 font-mono text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                    />
                  )}
                </div>
              </div>

              {/* Book / Subject */}
              <div>
                <label htmlFor="sq-book" className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                  কিতাব / বিষয় <span className="text-[var(--danger)]">*</span>
                </label>
                {availableBooks.length > 0 && (
                  <select
                    id="sq-book"
                    value={bookChoice}
                    onChange={(e) => setBookChoice(e.target.value)}
                    className="h-11 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  >
                    {availableBooks.map((book) => (
                      <option key={book.id} value={book.name}>
                        {book.name}
                      </option>
                    ))}
                    <option value={CUSTOM_VALUE}>নতুন কিতাব / নিজে লিখুন...</option>
                  </select>
                )}
                {(availableBooks.length === 0 || bookChoice === CUSTOM_VALUE) && (
                  <input
                    id={availableBooks.length === 0 ? 'sq-book' : undefined}
                    type="text"
                    value={customBook}
                    onChange={(e) => setCustomBook(e.target.value)}
                    placeholder="কিতাব বা বিষয়ের নাম লিখুন (যেমন: বুখারী ১ম)"
                    className={`${availableBooks.length > 0 ? 'mt-2' : ''} h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]`}
                  />
                )}
              </div>

              {/* File Picker (PDF / JPG / PNG) */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
                  ফাইল (PDF, JPG বা PNG · সর্বোচ্চ {UPLOAD_CONFIG.maxFileSizeMb} MB){' '}
                  <span className="text-[var(--danger)]">*</span>
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf,.jpg,.jpeg,image/jpeg,.png,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                  id="sq-file-input"
                />

                {!selectedFile ? (
                  <label
                    htmlFor="sq-file-input"
                    className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--canvas)] px-4 py-5 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/30"
                  >
                    <UploadCloud className="mb-2 h-7 w-7 text-[var(--accent)]" />
                    <span className="text-sm font-semibold text-[var(--ink)]">
                      ফাইল নির্বাচন করুন বা ছবি তুলুন
                    </span>
                    <span className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      PDF, JPG অথবা PNG · সর্বোচ্চ {UPLOAD_CONFIG.maxFileSizeMb} MB
                    </span>
                  </label>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] p-3">
                    {imagePreviewUrl ? (
                      <img
                        src={imagePreviewUrl}
                        alt="নির্বাচিত ছবির প্রিভিউ"
                        className="h-14 w-14 shrink-0 rounded-lg border border-[var(--border)] object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                        {fileMime === 'application/pdf' ? (
                          <FileText className="h-6 w-6" />
                        ) : (
                          <ImageIcon className="h-6 w-6" />
                        )}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--ink)]">
                        {selectedFile.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                        {fileExt.toUpperCase()} · {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      aria-label="ফাইল সরান"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Live Structured Path Preview */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                  <FolderTree className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Google Drive-এ যেভাবে সেভ হবে</span>
                </div>
                <p className="mt-1 break-words font-mono text-xs leading-relaxed text-[var(--ink)]">
                  {previewPath}
                </p>
              </div>

              {/* Optional Contributor Fields */}
              <div className="grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="sq-name" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                    আপনার নাম (ঐচ্ছিক)
                  </label>
                  <input
                    id="sq-name"
                    type="text"
                    value={contributorName}
                    onChange={(e) => setContributorName(e.target.value)}
                    placeholder="যেমন: মাওলানা আব্দুল্লাহ"
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="sq-contact" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                    মাদ্রাসা / মোবাইল (ঐচ্ছিক)
                  </label>
                  <input
                    id="sq-contact"
                    type="text"
                    value={contributorContact}
                    onChange={(e) => setContributorContact(e.target.value)}
                    placeholder="প্রয়োজনে যোগাযোগের তথ্য"
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sq-notes" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  সংক্ষিপ্ত মন্তব্য (ঐচ্ছিক)
                </label>
                <textarea
                  id="sq-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="প্রশ্নপত্রটি সম্পর্কে কোনো অতিরিক্ত তথ্য থাকলে লিখুন..."
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[var(--danger)]/30 bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--danger)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-contrast)] transition-all hover:bg-[var(--accent-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Google Drive-এ আপলোড হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-4 w-4" />
                    <span>প্রশ্ন জমা দিন</span>
                  </>
                )}
              </button>
            </form>
          )}
    </BottomSheet>
  );
}
