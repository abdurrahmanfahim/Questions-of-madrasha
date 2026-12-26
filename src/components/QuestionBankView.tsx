import { ChevronRight } from 'lucide-react';
import { BOOKS, JAMATS } from '../data/catalog';
import { toBn } from '../utils/bn';
import { getBankBook, questionNumbers } from '../utils/mumtahinQuestionBank';

interface QuestionBankViewProps {
  onSelectBook: (bookId: string) => void;
}

/** প্রশ্ন ব্যাংক ট্যাব: যে কিতাবগুলোতে নতুন প্রশ্ন বানানো যায়, জামাত অনুযায়ী। */
export function QuestionBankView({ onSelectBook }: QuestionBankViewProps) {
  const groups = JAMATS.map((jamat) => ({
    jamat,
    books: BOOKS.filter((b) => b.jamatSlug === jamat.slug && getBankBook(b.id)),
  })).filter((group) => group.books.length > 0);

  return (
    <section aria-labelledby="bank-heading" className="mx-auto max-w-3xl px-4 py-3 sm:px-6 sm:py-6">
      <h1 id="bank-heading" className="sr-only">
        প্রশ্ন ব্যাংক
      </h1>
      <p className="mb-4 text-sm text-[var(--ink-secondary)]">
        কিতাব বেছে প্রশ্ন নম্বর দিন, মুমতাহিনে নতুন প্রশ্নপত্র বানান।
      </p>

      <div className="space-y-6">
        {groups.map(({ jamat, books }) => (
          <div key={jamat.slug}>
            <h2 className="border-b border-[var(--border-strong)] pb-2 text-sm font-bold text-[var(--ink)]">
              {jamat.name}
            </h2>
            <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
              {books.map((book) => (
                <li key={book.id}>
                  <button
                    type="button"
                    onClick={() => onSelectBook(book.id)}
                    className="group flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                        {book.name}
                      </span>
                      <span className="block text-xs text-[var(--ink-muted)] tabular-nums">
                        {toBn(questionNumbers(book.id).length)}টি প্রশ্ন নম্বর
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
