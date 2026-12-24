import { type ReactNode } from 'react';

interface MarkdownViewerProps {
  markdown: string;
}

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g;
const BENGALI_RE = /[\u0980-\u09FF]/g;

function detectIsMostlyArabic(text: string): boolean {
  const arabicCount = (text.match(ARABIC_RE) || []).length;
  const bengaliCount = (text.match(BENGALI_RE) || []).length;
  if (arabicCount === 0) return false;
  return arabicCount > bengaliCount * 1.4;
}

function detectDocDir(body: string): 'rtl' | 'ltr' {
  return detectIsMostlyArabic(body) ? 'rtl' : 'ltr';
}

function stripFrontmatter(raw: string): string {
  const trimmed = raw.replace(/^\uFEFF/, '').trimStart();
  if (!trimmed.startsWith('---')) return raw;
  const match = trimmed.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  if (!match) return raw;
  return trimmed.slice(match[0].length).trimStart();
}

/**
 * Safely renders inline Markdown (**bold**, *italic*, `code`, <u>underline</u>)
 * strictly as React elements with zero raw HTML injection.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|<u>[\s\S]*?<\/u>|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-bold text-[var(--ink)]">
          {renderInline(token.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (token.startsWith('<u>') && token.endsWith('</u>')) {
      nodes.push(
        <u key={key} className="underline decoration-[var(--accent)] decoration-2 underline-offset-4">
          {renderInline(token.slice(3, -4), `${key}-u`)}
        </u>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[0.9em] text-[var(--ink)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), `${key}-i`)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

type Block =
  | { type: 'h1' | 'h2' | 'h3'; text: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'hr' }
  | { type: 'p'; lines: string[] };

function parseBlocks(body: string): Block[] {
  const lines = body.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const type = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
      blocks.push({ type, text: headingMatch[2].trim() });
      i++;
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'p', lines: paraLines });
  }

  return blocks;
}

export function MarkdownViewer({ markdown }: MarkdownViewerProps) {
  const body = stripFrontmatter(markdown);
  const docDir = detectDocDir(body);
  const blocks = parseBlocks(body);

  return (
    <article
      dir={docDir}
      className={`mx-auto max-w-3xl rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-6 shadow-sm sm:px-9 sm:py-8 ${
        docDir === 'rtl' ? 'font-arabic text-[1.125rem] leading-[2.05]' : 'text-[0.975rem] leading-[1.8]'
      }`}
    >
      <div className="space-y-4">
        {blocks.map((block, bIdx) => {
          const key = `b-${bIdx}`;
          if (block.type === 'hr') {
            return <hr key={key} className="my-5 border-[var(--border)]" />;
          }
          if (block.type === 'h1') {
            return (
              <h1
                key={key}
                dir="auto"
                className={`text-center font-bold text-[var(--accent)] ${
                  docDir === 'rtl' ? 'text-2xl leading-relaxed sm:text-3xl' : 'text-lg sm:text-xl'
                }`}
              >
                {renderInline(block.text, key)}
              </h1>
            );
          }
          if (block.type === 'h2') {
            return (
              <h2
                key={key}
                dir="auto"
                className={`mt-6 border-b border-[var(--border)] pb-1.5 font-bold text-[var(--ink)] ${
                  docDir === 'rtl' ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                }`}
              >
                {renderInline(block.text, key)}
              </h2>
            );
          }
          if (block.type === 'h3') {
            return (
              <h3
                key={key}
                dir="auto"
                className={`mt-4 font-bold text-[var(--ink)] ${
                  docDir === 'rtl' ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
                }`}
              >
                {renderInline(block.text, key)}
              </h3>
            );
          }
          if (block.type === 'blockquote') {
            return (
              <div
                key={key}
                dir="auto"
                className={`rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-4 py-3 text-[var(--ink-secondary)] ${
                  docDir === 'rtl'
                    ? 'border-r-4 border-r-[var(--accent)] text-base leading-[1.9]'
                    : 'border-l-4 border-l-[var(--accent)] text-sm leading-relaxed'
                }`}
              >
                {block.lines.map((line, lIdx) => (
                  <p key={`${key}-q-${lIdx}`} dir="auto" className={lIdx > 0 ? 'mt-1' : undefined}>
                    {renderInline(line, `${key}-q-${lIdx}`)}
                  </p>
                ))}
              </div>
            );
          }
          if (block.type === 'ul') {
            return (
              <ul
                key={key}
                className={`space-y-2 ${docDir === 'rtl' ? 'pr-4' : 'pl-4'}`}
              >
                {block.items.map((item, iIdx) => {
                  const isArabicItem = detectIsMostlyArabic(item);
                  return (
                    <li
                      key={`${key}-ul-${iIdx}`}
                      dir={isArabicItem ? 'rtl' : 'ltr'}
                      className={`text-[var(--ink)] ${
                        isArabicItem && docDir === 'ltr' ? 'font-arabic text-[1.1rem] leading-[1.95]' : ''
                      }`}
                    >
                      {renderInline(item, `${key}-ul-${iIdx}`)}
                    </li>
                  );
                })}
              </ul>
            );
          }
          if (block.type === 'ol') {
            return (
              <ol
                key={key}
                className={`list-decimal space-y-2 ${docDir === 'rtl' ? 'pr-6' : 'pl-6'}`}
              >
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-ol-${iIdx}`} dir="auto" className="text-[var(--ink)]">
                    {renderInline(item, `${key}-ol-${iIdx}`)}
                  </li>
                ))}
              </ol>
            );
          }

          if (block.type !== 'p') return null;

          return (
            <div key={key} className="space-y-1.5 text-[var(--ink)]">
              {block.lines.map((line, lIdx) => {
                const isArabicLine = detectIsMostlyArabic(line);
                return (
                  <p
                    key={`${key}-p-${lIdx}`}
                    dir={isArabicLine ? 'rtl' : 'ltr'}
                    className={
                      isArabicLine && docDir === 'ltr'
                        ? 'font-arabic rounded-md bg-[var(--canvas)]/70 px-3 py-2 text-[1.15rem] leading-[2]'
                        : undefined
                    }
                  >
                    {renderInline(line, `${key}-p-${lIdx}`)}
                  </p>
                );
              })}
            </div>
          );
        })}
      </div>
    </article>
  );
}
