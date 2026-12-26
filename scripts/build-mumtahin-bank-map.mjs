// মুমতাহিনের প্রশ্নব্যাংক-ইনডেক্স থেকে src/data/mumtahinBankMap.json বানায়। মুমতাহিনে ব্যাংক বদলালে আবার চালান।
// ব্যবহার: node scripts/build-mumtahin-bank-map.mjs <mumtahin>/public/question-bank/index.json
import { readFileSync, writeFileSync } from 'node:fs';

const indexPath = process.argv[2];
if (!indexPath) {
  console.error('ব্যবহার: node scripts/build-mumtahin-bank-map.mjs <mumtahin>/public/question-bank/index.json');
  process.exit(1);
}

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const dataDir = new URL('../src/data/', import.meta.url);
const index = read(indexPath);
const jsonMap = read(new URL('mumtahinJsonMap.json', dataDir));

const nfc = (s) => s.normalize('NFC');
const toYear = (s) => Number(s.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)));

// মুমতাহিনের ব্যাংক এই অ্যাপের mumtahin_json থেকেই বানানো: মারহালা-ফোল্ডার ও কিতাবের নাম একই
const bank = new Map();
for (const marhala of index.marhalas) {
  for (const book of marhala.books) {
    const q = Object.fromEntries(book.questions.map((x) => [x.no, x.years.map(toYear).sort((a, b) => a - b)]));
    bank.set(nfc(`${marhala.name}/${book.name}`), { m: marhala.id, b: book.id, q });
  }
}

const books = {};
const problems = new Set();
for (const [entryId, path] of Object.entries(jsonMap)) {
  const [, marhala, , file] = path.split('/');
  const name = file.replace(/\s*-\s*[০-৯\d]{4}\.json$/, '');
  const bookId = entryId.replace(/-\d{4}$/, '');
  const hit = bank.get(nfc(`${marhala}/${name}`));
  if (!hit) problems.add(`${bookId}: মুমতাহিনে "${marhala}/${name}" নেই`);
  else if (books[bookId] && books[bookId] !== hit) problems.add(`${bookId}: দুটি আলাদা কিতাবের সাথে মিলছে`);
  else books[bookId] = hit;
}
const used = new Set(Object.values(books));
for (const [key, value] of bank) if (!used.has(value)) problems.add(`ক্যাটালগে নেই: ${key}`);

if (problems.size) {
  console.error([...problems].join('\n'));
  process.exit(1);
}

const lines = Object.keys(books)
  .sort()
  .map((id) => `    ${JSON.stringify(id)}: ${JSON.stringify(books[id])}`);
writeFileSync(new URL('mumtahinBankMap.json', dataDir), `{\n  "books": {\n${lines.join(',\n')}\n  }\n}\n`);
console.log(`${lines.length}টি কিতাব লেখা হলো`);
