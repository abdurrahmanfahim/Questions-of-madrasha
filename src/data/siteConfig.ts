export interface ContactLink {
  id: string;
  label: string;
  href: string;
  external?: boolean;
}

export interface PromotedApp {
  id: 'mumtahin' | 'khateeb' | 'munshee' | 'camelang';
  name: string;
  englishName: string;
  monogram: string;
  shortFocus: string;
  /** One-line benefit shown in the banner and on the app card. */
  headline: string;
  /** Brand colour: dark enough for white button text. */
  color: string;
  tagline: string;
  priceLabel: string;
  accessNote: string;
  url: string;
  domainLabel: string;
  logoPath: string | null;
  needsLightBackdrop: boolean;
  features: string[];
  contactPhone?: {
    display: string;
    telHref: string;
    whatsappHref: string;
  };
}

export const AUTHOR_INFO = {
  name: 'মুফতী জহিরুল ইসলাম',
  role: 'মুহাদ্দিস ও কম্পিউটার অপারেটর',
  institution: 'জামি‘আতুল অলিজা ইসলামিয়া মাদরাসা, গাজীপুর',
  contacts: [
    { id: 'phone', label: 'ফোন', href: 'tel:+8801742812210', external: false },
    { id: 'whatsapp', label: 'হোয়াটসঅ্যাপ', href: 'https://wa.me/8801742812210', external: true },
    { id: 'telegram', label: 'টেলিগ্রাম', href: 'https://t.me/johirarif', external: true },
    { id: 'imo', label: 'ইমো', href: 'https://fimo.onelink.me/?QQl/sm', external: true },
    { id: 'facebook', label: 'ফেসবুক', href: 'https://www.facebook.com/786johir', external: true },
    { id: 'github', label: 'গিটহাব', href: 'https://github.com/maktaba-johir', external: true },
  ] as ContactLink[],
};

export const REPO_INFO = {
  upstreamSlug: 'abdurrahmanfahim/Questions-of-madrasha',
  upstreamUrl: 'https://github.com/abdurrahmanfahim/Questions-of-madrasha',
  rootFolderName: 'মখযানুল আসইলাহ প্রশ্নভান্ডার',
};

/**
 * ডেভেলপার পরিচিতি (আব্দুর রহমান ফাহিম)
 */
export const DEVELOPER_PROFILE = {
  name: 'আব্দুর রহমান ফাহিম',
  monogram: 'AF',
  role: 'ফ্রন্ট-এন্ড ও ফুল-স্ট্যাক ওয়েব ডেভেলপার',
  bio: 'শিক্ষক ও সাধারণ ব্যবহারকারীদের জন্য দ্রুতগতির, মিনিমালিস্ট এবং অফলাইন-সক্ষম ওয়েব অ্যাপ (PWA) তৈরি করেন। React, Next.js, TypeScript এবং কাস্টম ইউআই ডিজাইনে তার বিশেষ দক্ষতা রয়েছে।',
  githubUrl: 'https://github.com/abdurrahmanfahim',
  licensePhone: {
    display: '+880 1613-529163',
    telHref: 'tel:+8801613529163',
    whatsappHref: 'https://wa.me/8801613529163',
  },
};

/**
 * প্রমোশনাল অ্যাপ তালিকা — মুমতাহিনের লোগো পাওয়া গেলে logoPath আপডেট করলেই বসবে।
 */
export const PROMOTED_APPS: PromotedApp[] = [
  {
    id: 'mumtahin',
    headline: 'মোবাইলেই বানান প্রশ্নপত্র',
    color: '#1d7368',
    name: 'মুমতাহিন',
    englishName: 'Mumtahin',
    monogram: 'মু',
    shortFocus: 'প্রশ্নপত্র, রুটিন ও রেজাল্ট',
    tagline: 'মাদ্রাসা, স্কুল ও কোচিংয়ের জন্য প্রশ্নপত্র তৈরি, সাজানো ও ব্যবস্থাপনা।',
    priceLabel: 'লেখা/সেভ ফ্রি; এক্সপোর্টে ৩ দিনের ট্রায়াল ও লাইসেন্স',
    accessNote: 'প্লে-স্টোরে নেই; ব্রাউজার থেকে ইনস্টল করা যায় (PWA)',
    url: 'https://mumtahin.pages.dev',
    domainLabel: 'mumtahin.pages.dev',
    logoPath: '/assets/aistudio/android-chrome-192x192_a8c08193.png',
    needsLightBackdrop: true,
    features: [
      'আরবি, উর্দু, বাংলা ও ইংরেজি ভাষা; গণিত/বিজ্ঞানের সূত্র, ছবি, টেবিল ও ২ কলাম',
      'অটো-ফরম্যাট, টেমপ্লেট সেভ এবং এক A4/Letter পেজে পাশাপাশি ২টি প্রশ্নপত্র',
      'MS Word ও PDF এক্সপোর্ট; মুনশির রুটিন ও ফলাফল এক ক্লিকে সাজানো',
      'ডেটা নিজ ডিভাইসে থাকে এবং নিজস্ব Google Drive-এ অটো ব্যাকআপ হয়',
    ],
    contactPhone: DEVELOPER_PROFILE.licensePhone,
  },
  {
    id: 'khateeb',
    headline: 'বয়ান লিখুন, গুছিয়ে রাখুন',
    color: '#8a5a12',
    name: 'খতিব',
    englishName: 'Khateeb',
    monogram: 'খ',
    shortFocus: 'বয়ান লেখা, রেফারেন্স ও আর্কাইভ',
    tagline: 'কাগজের ঝামেলা ছাড়া বয়ান লেখা, সংরক্ষণ ও শেয়ার করার ফ্রি ওয়েব অ্যাপ।',
    priceLabel: 'ফ্রি',
    accessNote: 'অফলাইনে সেভ করা বয়ান পড়ার সুবিধা',
    url: 'https://khateeb.pages.dev',
    domainLabel: 'khateeb.pages.dev',
    logoPath: '/assets/aistudio/khateeb_c2413bf8.png',
    needsLightBackdrop: false,
    features: [
      'বিষয়ভিত্তিক আয়াত ও হাদিসের রেফারেন্স দ্রুত খোঁজা',
      'উপলক্ষভিত্তিক (রমাদান, কুরবানি, মুহাররম, শবে বরাত) বয়ান আর্কাইভ',
      'নিজের বয়ান সংরক্ষণ, পছন্দের অংশ নোট ও বুকমার্ক',
      'টেক্সট ও PDF ডাউনলোড/শেয়ার এবং অফলাইনে পড়া',
    ],
    contactPhone: DEVELOPER_PROFILE.licensePhone,
  },
  {
    id: 'munshee',
    headline: 'ফল, হাজিরা আর ফি এক জায়গায়',
    color: '#2f5cb0',
    name: 'মুনশি',
    englishName: 'Munshee',
    monogram: 'ম',
    shortFocus: 'একক শিক্ষকের ফল, হাজিরা ও ফি',
    tagline: 'একক শিক্ষকের জন্য একাডেমিক ও প্রশাসনিক হিসাব-নিকাশের সহজ সমাধান।',
    priceLabel: 'ফ্রি',
    accessNote: 'রোল সিস্টেম ছাড়া সহজ ব্যবহার ও অফলাইন ব্যাকআপ',
    url: 'https://munshee.pages.dev',
    domainLabel: 'munshee.pages.dev',
    logoPath: '/assets/aistudio/munshee_af310f8c.png',
    needsLightBackdrop: true,
    features: [
      'পরীক্ষার ফল, মেধাক্রম, নম্বরপত্র, প্রবেশপত্র, সিট প্ল্যান ও সনদপত্র',
      'দৈনিক হাজিরা, অটো ক্লাস রুটিন ও ছাত্র-ডায়েরি/ভর্তি ফর্ম',
      'ফি খাত, বিল, আদায়, রশিদ, বকেয়া ও ছাড় হিসাব ব্যবস্থাপনা',
      'ফোনেই ডেটা, অফলাইন ব্যবহার ও Google Drive ব্যাকআপ',
    ],
    contactPhone: DEVELOPER_PROFILE.licensePhone,
  },
  {
    id: 'camelang',
    headline: 'খেলতে খেলতে আরবি শিখুক ছোটরা',
    color: '#b34a18',
    name: 'Camelang',
    englishName: 'Camelang',
    monogram: 'C',
    shortFocus: 'ছোটদের আরবি ভাষা শেখা',
    tagline: 'ডুওলিঙ্গো অ্যাপের মতো আনন্দময় অনুশীলনে ছোটদের আরবি শেখার ওয়েব অ্যাপ।',
    priceLabel: 'বিস্তারিত সাইটে',
    accessNote: 'ব্রাউজারে সরাসরি ব্যবহারযোগ্য',
    url: 'https://camelang.pages.dev',
    domainLabel: 'camelang.pages.dev',
    logoPath: '/assets/camelang-icon.png',
    needsLightBackdrop: true,
    features: [
      'ছোট ছোট ইন্টারেক্টিভ পাঠের মাধ্যমে ধাপে ধাপে আরবি শিক্ষা',
      'শিশু ও নতুন শিক্ষার্থীদের উপযোগী সহজ ও মজার অনুশীলন',
      'যেকোনো ফোন, ট্যাব বা পিসির ব্রাউজার থেকেই ব্যবহারযোগ্য',
    ],
    contactPhone: DEVELOPER_PROFILE.licensePhone,
  },
];

/**
 * প্রশ্নপত্র জমা দেওয়ার ফর্ম ও Google Apps Script সেটিংস।
 * Cloudflare Pages / .env ফাইলে VITE_QUESTION_UPLOAD_URL বসালেই সরাসরি ড্রাইভে আপলোড চালু হবে।
 */
export const UPLOAD_CONFIG = {
  appsScriptUrl: (import.meta.env.VITE_QUESTION_UPLOAD_URL as string | undefined)?.trim() || '',
  rootFolderLabel: 'মখযানুল আসইলাহ জমাকৃত প্রশ্ন',
  maxFileSizeBytes: 15 * 1024 * 1024, // 15 MB
  maxFileSizeMb: 15,
  allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
  allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  boards: [
    'বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ',
    'আল-হাইআতুল উলয়া লিল-জামি‘আতিল কওমিয়া',
    'তানযীমুল মাদারিস',
    'আযাদ দ্বীনী এদারা',
    'অন্যান্য বোর্ড',
  ],
};

export const CONTRIBUTE_BANNER_COPY = {
  title: 'পুরোনো প্রশ্নপত্র আছে?',
  subtitle: 'PDF বা স্পষ্ট ছবি জমা দিয়ে সবার উপকারে অংশ নিন',
  cta: 'প্রশ্ন জমা দিন',
};

