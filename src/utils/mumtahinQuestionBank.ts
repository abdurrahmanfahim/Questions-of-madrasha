// মুমতাহিনের প্রশ্নব্যাংকে পাঠানো: কিতাব + প্রশ্ন নম্বর → /question-bank লিংক। মুমতাহিন সেখানে AI দিয়ে নতুন প্রশ্নপত্র
// বানায়; এই অ্যাপ কোনো প্রম্পট বা প্রশ্নের লেখা পাঠায় না। (পুরো পেপার হুবহু পাঠানো আলাদা: mumtahinHandoff.ts)
// হ্যান্ডওভার: docs/HANDOVER-mumtahin-question-bank.md
import bankMap from '../data/mumtahinBankMap.json';
import { MUMTAHIN_URL } from './mumtahinHandoff';

/** ডিফল্ট চালু। VITE_ENABLE_MUMTAHIN_QUESTION_BANK=false দিলে বন্ধ। */
export const ENABLE_MUMTAHIN_QUESTION_BANK =
  import.meta.env.VITE_ENABLE_MUMTAHIN_QUESTION_BANK !== 'false';

const BASE_URL = String(import.meta.env.VITE_MUMTAHIN_URL || MUMTAHIN_URL).replace(/\/+$/, '');

/** মুমতাহিন years না পেলে সর্বশেষ এই ক'টি সাল নেয়। */
export const DEFAULT_YEAR_COUNT = 5;

export type BankMode = 'mix' | 'new';

export interface BankBook {
  /** মুমতাহিনের মারহালা id */
  m: string;
  /** মুমতাহিনের কিতাব id */
  b: string;
  /** প্রশ্ন নম্বর → যে যে সালে আছে */
  q: Record<string, number[]>;
}

const BOOKS: Record<string, BankBook> = bankMap.books;

/** bookId হলো ক্যাটালগের Book.id (যেমন "hiea-b1")। */
export function getBankBook(bookId: string): BankBook | null {
  return BOOKS[bookId] ?? null;
}

export function questionNumbers(bookId: string): number[] {
  return Object.keys(getBankBook(bookId)?.q ?? {})
    .map(Number)
    .sort((a, b) => a - b);
}

/** বাছাই করা নম্বরগুলোর যেকোনোটায় যে যে সাল আছে, নতুন আগে। */
export function yearsFor(bookId: string, nos: number[]): number[] {
  const book = getBankBook(bookId);
  if (!book) return [];
  return [...new Set(nos.flatMap((no) => book.q[no] ?? []))].sort((a, b) => b - a);
}

/** যে নম্বরের কিছুই ওই সালগুলোতে নেই (মুমতাহিন তখন "তৈরি করুন" আটকে রাখে)। */
export function missingNumbers(
  bookId: string,
  nos: number[],
  years: number[] = yearsFor(bookId, nos).slice(0, DEFAULT_YEAR_COUNT),
): number[] {
  const book = getBankBook(bookId);
  return nos.filter((no) => !book?.q[no]?.some((year) => years.includes(year)));
}

/** লিংকের চুক্তি: /question-bank?v=1&m=…&b=…&q=1,2[&years=2025,2026][&mode=new] */
export function buildQuestionBankUrl(
  bookId: string,
  nos: number[],
  options: { years?: number[]; mode?: BankMode } = {},
): string {
  const book = getBankBook(bookId);
  const picked = [...new Set(nos)].sort((a, b) => a - b);
  if (!book || !picked.length || picked.some((no) => !book.q[no])) {
    throw new Error('এই কিতাবের প্রশ্ন নম্বর ঠিক নেই');
  }
  let url = `${BASE_URL}/question-bank?v=1&m=${book.m}&b=${book.b}&q=${picked.join(',')}`;
  if (options.years?.length) {
    const years = yearsFor(bookId, picked).filter((year) => options.years?.includes(year));
    if (!years.length) throw new Error('বাছাই করা সালে কোনো প্রশ্ন নেই');
    url += `&years=${years.join(',')}`;
  }
  if (options.mode === 'new') url += '&mode=new';
  return url;
}
