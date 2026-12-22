# অবদান, Fork ও Pull Request নির্দেশিকা

**মাখযানুল আসইলাহ (مخزن الأسئلة)** প্রশ্নভান্ডারে নতুন প্রশ্নপত্র যুক্ত করতে বা এই আধুনিক React সংস্কার মূল রিপোজিটরিতে পাঠাতে নিচের ধাপগুলো অনুসরণ করুন।

---

## ১. মূল রিপোজিটরি Fork ও Clone করুন

1. GitHub-এ [abdurrahmanfahim/Questions-of-madrasha](https://github.com/abdurrahmanfahim/Questions-of-madrasha) রিপোজিটরিতে যান।
2. উপরের ডানদিকে **Fork** বাটনে ক্লিক করে রিপোজিটরিটি আপনার নিজের GitHub অ্যাকাউন্টে নিন।
3. আপনার কম্পিউটারে ক্লোন করুন:

```bash
git clone https://github.com/<আপনার-ইউজারনেম>/Questions-of-madrasha.git
cd Questions-of-madrasha
```

---

## ২. `public/` ফোল্ডারে PDF ফাইল সাজিয়ে রাখুন

Google Drive থেকে ডাউনলোড করা প্রশ্নপত্রের ফোল্ডারটি সরাসরি প্রজেক্টের `public/` ফোল্ডারের ভেতরে নিচের কাঠামো অনুযায়ী রাখুন:

```text
public/মখযানুল আসইলাহ প্রশ্নভান্ডার/<জামাতের নাম>/<কিতাব ফোল্ডার>/<সাল> - <কিতাব>.pdf
```

উদাহরণ:

```text
public/মখযানুল আসইলাহ প্রশ্নভান্ডার/মেশকাত জামাত/মিশকাত ১ম/2025 - মিশকাত ১ম.pdf
```

> **সতর্কতা**: Cloudflare Pages-এ প্রতিটি স্ট্যাটিক ফাইলের সর্বোচ্চ সীমা **২৫ MB**। কোনো PDF ফাইল ২৫ MB-এর বড় হলে আপলোডের আগে কম্প্রেস করে নিন।

---

## ৩. লোকালি চালিয়ে পরীক্ষা করুন

```bash
npm install
npm run dev
```

ব্রাউজারে অ্যাপ খুলে যাচাই করুন:
- PDF প্রিভিউ ও একক ডাউনলোড ঠিকমতো কাজ করছে কি না।
- ফোল্ডার বা সালভিত্তিক ZIP ডাউনলোড সঠিকভাবে তৈরি হচ্ছে কি না।
- প্রোডাকশন বিল্ড যাচাই করুন:

```bash
npm run build
```

---

## ৪. নতুন ব্রাঞ্চ পুশ করে Pull Request (PR) পাঠান

```bash
git checkout -b redesign-react-app
git add .
git commit -m "Modern React redesign with local PDFs and ZIP downloads"
git push -u origin redesign-react-app
```

এরপর:
1. GitHub-এ আপনার Fork করা রিপোজিটরির পেজে যান।
2. **Compare & pull request** বাটনে ক্লিক করুন।
3. **Base repository** হিসেবে মূল রিপোজিটরি নির্বাচন করুন।
4. পরিবর্তনের সংক্ষিপ্ত বিবরণ লিখে **Create pull request** বাটনে ক্লিক করুন।

---

## ৫. Cloudflare Pages-এ ফ্রি হোস্টিং

1. Cloudflare ড্যাশবোর্ডে **Workers & Pages → Create → Pages → Connect to Git** নির্বাচন করুন।
2. আপনার GitHub রিপোজিটরি সিলেক্ট করুন।
3. বিল্ড সেটিংস দিন:
   - **Framework preset**: `Vite` (বা `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. **Save and Deploy** ক্লিক করলেই সাইটটি লাইভ হয়ে যাবে। (`public/_redirects` ফাইলটি SPA রাউটিংয়ের জন্য আগে থেকেই যুক্ত আছে।)

---

## ক্রেডিট

- **মূল সংকলন**: মুফতী জহিরুল ইসলাম (মুহাদ্দিস ও কম্পিউটার অপারেটর, জামি‘আতুল অলিজা ইসলামিয়া মাদরাসা, গাজীপুর)
- **সংস্কার ও আধুনিকায়ন**: আব্দুর রহমান ফাহিম
