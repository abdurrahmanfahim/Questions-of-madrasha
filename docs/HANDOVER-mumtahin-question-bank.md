# হ্যান্ডওভার: মুমতাহিনে “নতুন প্রশ্ন বানান” (UI/UX)

## লক্ষ্য
কিতাবের পাতায় শিক্ষক প্রশ্ন নম্বর (চাইলে সাল ও ধরন) বাছবেন → মুমতাহিন খুলবে, বাছাই আগে থেকে বসানো → সেখানে “তৈরি করুন” চাপলে AI নতুন প্রশ্নপত্র বানাবে। এই অ্যাপ প্রম্পট বা প্রশ্নের লেখা পাঠায় না।

আগের “এই প্রশ্ন তৈরি করুন” (পুরো পেপার হুবহু, `/import/paper`) যেমন আছে তেমন থাকবে।

## অবস্থা
- ব্রাঞ্চ: `feat/mumtahin-question-bank` (`main` থেকে)
- হয়েছে: লিংক বানানোর কোড, কিতাব-ম্যাপ (৫৬টি), ম্যাপ-স্ক্রিপ্ট, env flag
- হয়েছে: UI/UX
- আটকে: মুমতাহিনের `/question-bank` রুট `kasibatuljannah/mumtahin`-এর `feat/question-bank` ব্রাঞ্চে আছে। ডেপ্লয় না হওয়া পর্যন্ত flag ডিফল্ট `false`।

## বেস API: `src/utils/mumtahinQuestionBank.ts`

```ts
ENABLE_MUMTAHIN_QUESTION_BANK                 // VITE_ENABLE_MUMTAHIN_QUESTION_BANK === 'true' (ডিফল্ট false)
getBankBook(bookId)                           // bookId = ক্যাটালগের Book.id; null হলে বাটন নয়
questionNumbers(bookId)                       // [1, 2, 3, 4, 5]
yearsFor(bookId, nos)                         // নতুন সাল আগে; default = প্রথম DEFAULT_YEAR_COUNT টি
missingNumbers(bookId, nos, years)            // কিছু ফেরত এলে বাটন বন্ধ
buildQuestionBankUrl(bookId, nos, { years, mode })   // ভুল ইনপুটে throw
```

লিংকের গড়ন:

```
https://mumtahin.pages.dev/question-bank?v=1&m=dawra&b=bukhari-1&q=1,2&years=2025,2026&mode=new
```

## UI/UX

**প্রবেশ:** `FolderBrowser.tsx`-এর কিতাব পাতা (Level 3), আরবি নাম আর টুলবারের মাঝে বাটন “নতুন প্রশ্ন বানান”।
শর্ত: `ENABLE_MUMTAHIN_QUESTION_BANK && getBankBook(activeBook.id)`।

**শীট** (`BottomSheet` দিয়ে):

1. প্রশ্ন নম্বর: বহু-বাছাই চিপ। সহায়ক লেখা “যতটুকু পড়া হয়েছে তার প্রশ্ন নম্বর বাছুন”।
2. সাল: চিপ, শুরুতে সর্বশেষ ৫টি বাছা। শিক্ষক সালে হাত না দিলে নম্বর বদলালে আবার সর্বশেষ ৫টি।
3. ধরন: “আগের উপপ্রশ্ন থেকে” (`mix`, default) / “নতুন উপপ্রশ্ন” (`new`)।
4. নোট: “ইবারত মূল কিতাবের সাথে মিলিয়ে নিন”।
5. ফুটার: “মুমতাহিনে খুলুন” — `<a href={url} target="_blank" rel="noopener">` (`window.open` লাগবে না)। নিচে ছোট লেখা: “মুমতাহিনে গিয়ে ‘তৈরি করুন’ চাপুন”।

**অবস্থা:** নম্বর বাছা নেই → বাটন বন্ধ। `missingNumbers` → কোন নম্বর তা লিখে দিন। অফলাইন (`useOnlineStatus`) → বন্ধ ও বার্তা।

**ডিজাইন:** বিদ্যমান CSS ভ্যারিয়েবল (`--accent`, `--border`, `--ink`), বাংলা সংখ্যায় `toBn`, চিপ ও বাটন অন্তত ৪৪px, ডার্ক মোড।

**ফোনের back:** শুধু শীট বন্ধ হবে। `App.tsx`-এর `filterOpen`-এর ধাঁচে `NavSnapshot`-এ `bankOpen`: খুলতে `pushNavState({ bankOpen: true })`, বন্ধ করতে `popOrReplaceClose({ bankOpen: false }, bankOpen)`।

## ফাইলের সীমা
- বদলাবে: `src/components/QuestionBankSheet.tsx` (নতুন), `src/components/FolderBrowser.tsx`, `src/App.tsx` (শুধু শীট খোলা/বন্ধ ও back)
- ছোঁবে না: `public/**`, `src/data/**`, `src/utils/mumtahinHandoff.ts`, `vite.config.ts`, `package.json`, লিংকের গড়ন

## যাচাই
- `npm run lint && npm run build`
- flag `false`: অ্যাপে কিছুই বদলায় না
- `.env.local`-এ flag `true` আর `VITE_MUMTAHIN_URL=<মুমতাহিন feat/question-bank-এর লোকাল বা প্রিভিউ>`: লিংক খুললে মুমতাহিনে একই কিতাব, নম্বর, সাল বাছা থাকে
- ৩৬০px প্রস্থ, ডার্ক মোড, ফোনের back

## সাবধান
- `.gitignore` নেই, তাই `git add -A` নয়। lockfile `bun.lock`; npm চালালে `--no-package-lock`।
- মুমতাহিনে ব্যাংক বদলালে: `node scripts/build-mumtahin-bank-map.mjs <mumtahin>/public/question-bank/index.json`

## ডেটার সমস্যা (UI থেকে আলাদা কাজ)

**১. কাফিয়া জামাতের “কাফিয়া” (`kafiea-kf`, ২০২২–২৬) আসলে সানাবিয়া উলইয়ার পেপার।**
পাঁচ সালের PDF-ই `sorhe-bekaea-kf1`-এর সাথে বাইট-ধরে একই। হেডারে `المرحلة: الثانوية العليا`, অথচ কাফিয়া জামাতের অন্য পেপারে `الثانوية`।
করণীয়: কাফিয়া জামাতের আসল ২০২৫ ও ২০২৬ পেপার বসানো, ২০২২–২৪ সরানো — এই রিপোতে (PDF, catalog, markdown, mumtahin_json) ও মুমতাহিনের ব্যাংকে।

**২. বালক/বালিকার তথ্য মুমতাহিনের ব্যাংকে নেই, এই ক্যাটালগে আছে:**

| মারহালা | বালিকা | বালক |
|---|---|---|
| ফযীলত | জালালাইন ১, ২; আকিদাতুত ত্বহাবী | বায়যাবী; শরহে নুখবা; তাহরীক |
| সানাবিয়া উলইয়া | কাফিয়া; দুরুসুল বালাগাহ; মুখতারাত | সিরাজী |
| ইবতিদাইয়্যাহ | এসো আরবি শিখি | তাইসীর ও ফারসি; উর্দু তেসরী |

## জেমিনি API key (মুমতাহিনের দিকে বাকি)

শীটে key দেওয়া বাধ্যতামূলক, অথবা “মুমতাহিনে আগেই যোগ করা আছে” বাছতে হয়। key দিলে লিংকের শেষে `#gk=<encodeURIComponent(key)>` যায়।

মুমতাহিনের `/question-bank` রুটকে করতে হবে:
1. `location.hash` থেকে `gk` পড়া।
2. সাথে সাথে `history.replaceState` দিয়ে hash মুছে ফেলা (লগ বা analytics-এর আগে)।
3. মুমতাহিনে যেখানে key জমা থাকে সেখানে রাখা। আগের key থাকলে না বদলে শিক্ষককে জিজ্ঞেস করা।

এটা না করা পর্যন্ত flag চালু করবেন না।
