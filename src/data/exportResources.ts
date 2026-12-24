export interface MarkdownPack {
  id: string;
  jamatSlug: string;
  jamatName: string;
  shortLabel: string;
  downloadFileName: string;
  relativePath: string;
  recordCount: number;
  sizeBytes: number;
  sizeLabel: string;
}

export interface ExtraFormatDescriptor {
  id: string;
  label: string;
  extension: string;
  description: string;
  available: boolean;
}

/**
 * জামাতভিত্তিক পরিষ্কার লিখিত প্রশ্ন (.txt) প্যাকের তালিকা।
 * মূল ফাইল থেকে ডাউনলোডের সময় স্বয়ংক্রিয়ভাবে পরিষ্কার ইউনিকোড টেক্সট (.txt) তৈরি হয়।
 */
export const MARKDOWN_PACKS: MarkdownPack[] = [
  {
    id: 'md-hiea',
    jamatSlug: 'hiea',
    jamatName: 'আল-হাইআতুল উলয়া',
    shortLabel: 'হাইআতুল উলয়া',
    downloadFileName: 'আল-হাইআতুল-উলয়া-প্রশ্নভান্ডার.txt',
    relativePath: 'markdown/hiea.md',
    recordCount: 40,
    sizeBytes: 242951,
    sizeLabel: '237 KB',
  },
  {
    id: 'md-meskat',
    jamatSlug: 'meskat',
    jamatName: 'মেশকাত জামাত',
    shortLabel: 'মেশকাত (ফযীলাত)',
    downloadFileName: 'মেশকাত-জামাত-প্রশ্নভান্ডার.txt',
    relativePath: 'markdown/meskat.md',
    recordCount: 53,
    sizeBytes: 321710,
    sizeLabel: '314 KB',
  },
  {
    id: 'md-sorhe-bekaea',
    jamatSlug: 'sorhe-bekaea',
    jamatName: 'শরহে বেকায়া জামাত',
    shortLabel: 'শরহে বেকায়া (সানাভিয়্যাহ উলইয়া)',
    downloadFileName: 'শরহে-বেকায়া-প্রশ্নভান্ডার.txt',
    relativePath: 'markdown/sorhe-bekaea.md',
    recordCount: 50,
    sizeBytes: 271489,
    sizeLabel: '265 KB',
  },
  {
    id: 'md-kafiea',
    jamatSlug: 'kafiea',
    jamatName: 'কাফিয়া জামাত',
    shortLabel: 'কাফিয়া (সানাভিয়্যাহ)',
    downloadFileName: 'কাফিয়া-জামাত-প্রশ্নভান্ডার.txt',
    relativePath: 'markdown/kafiea.md',
    recordCount: 19,
    sizeBytes: 102589,
    sizeLabel: '100 KB',
  },
  {
    id: 'md-nahbemir',
    jamatSlug: 'nahbemir',
    jamatName: 'নাহবেমীর জামাত',
    shortLabel: 'নাহবেমীর (মুতাওয়াসসিতাহ)',
    downloadFileName: 'নাহবেমীর-জামাত-প্রশ্নভান্ডার.txt',
    relativePath: 'markdown/nahbemir.md',
    recordCount: 61,
    sizeBytes: 365705,
    sizeLabel: '357 KB',
  },
  {
    id: 'md-tysir',
    jamatSlug: 'tysir',
    jamatName: 'তাইসীর জামাত',
    shortLabel: 'তাইসীর (ইবতিদাইয়্যাহ)',
    downloadFileName: 'তাইসীর-জামাত-প্রশ্নভান্ডার.txt',
    relativePath: 'markdown/tysir.md',
    recordCount: 38,
    sizeBytes: 222044,
    sizeLabel: '217 KB',
  },
];

export const TOTAL_MARKDOWN_RECORDS = MARKDOWN_PACKS.reduce((sum, p) => sum + p.recordCount, 0);
export const TOTAL_MARKDOWN_SIZE_LABEL = '1.5 MB';

export function getMarkdownPackByJamat(jamatSlug: string): MarkdownPack | undefined {
  return MARKDOWN_PACKS.find((p) => p.jamatSlug === jamatSlug);
}

/**
 * ভবিষ্যতে নতুন ফরম্যাট (যেমন JSON, DOCX) যোগ করার জন্য সম্প্রসারণযোগ্য রেজিস্ট্রি।
 */
export const EXPORT_FORMATS: ExtraFormatDescriptor[] = [
  {
    id: 'text',
    label: 'লিখিত প্রশ্ন',
    extension: '.txt',
    description: 'সব প্রশ্নপত্র পরিষ্কার প্লেইন টেক্সট (.txt) আকারে — যেকোনো মোবাইলে সহজেই পড়া ও কপি করার উপযোগী।',
    available: true,
  },
];
