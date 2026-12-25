const SPELLINGS: [RegExp, string][] = [
  [/bukhari/g, 'বুখারি'],
  [/muslim/g, 'মুসলিম'],
  [/tirmi[dzj]h?i/g, 'তিরমিযি'],
  [/hidaya[h]?/g, 'হেদায়া'],
  [/mishkat/g, 'মিশকাত'],
  [/kafiy?a[h]?/g, 'কাফিয়া'],
  [/na[h]?w?b[ae]mir/g, 'নাহবেমির'],
  [/বোখারি/g, 'বুখারি'],
  [/হিদায়া/g, 'হেদায়া'],
  [/তিরমিজি/g, 'তিরমিযি'],
];

/** Fold digit scripts and common spelling variants so that search is forgiving. */
export function normalizeSearch(text: string): string {
  let out = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ী/g, 'ি')
    .replace(/ূ/g, 'ু');
  for (const [pattern, replacement] of SPELLINGS) {
    out = out.replace(pattern, replacement.normalize('NFC').replace(/ী/g, 'ি'));
  }
  return out;
}

/** Every word of the query must appear somewhere in the text. */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = normalizeSearch(text);
  return normalizeSearch(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}
