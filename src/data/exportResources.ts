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
 * জামাতভিত্তিক পরিষ্কার মার্কডাউন (.md) ফাইলের তালিকা।
 * প্রতিটি ফাইলে সংশ্লিষ্ট জামাতের সকল প্রশ্নপত্র রয়েছে (ব্যবহারের আগে মূল কপির সাথে মিলিয়ে নিন)।
 */
export const MARKDOWN_PACKS: MarkdownPack[] = [
  {
    id: 'md-hiea',
    jamatSlug: 'hiea',
    jamatName: 'আল-হাইআতুল উলয়া',
    shortLabel: 'হাইআতুল উলয়া',
    downloadFileName: 'আল-হাইআতুল-উলয়া-প্রশ্নভান্ডার.md',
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
    downloadFileName: 'মেশকাত-জামাত-প্রশ্নভান্ডার.md',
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
    downloadFileName: 'শরহে-বেকায়া-প্রশ্নভান্ডার.md',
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
    downloadFileName: 'কাফিয়া-জামাত-প্রশ্নভান্ডার.md',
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
    downloadFileName: 'নাহবেমীর-জামাত-প্রশ্নভান্ডার.md',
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
    downloadFileName: 'তাইসীর-জামাত-প্রশ্নভান্ডার.md',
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
 * ভবিষ্যতে নতুন ফরম্যাট (যেমন JSON, TXT, DOCX) যোগ করার জন্য সম্প্রসারণযোগ্য রেজিস্ট্রি।
 */
export const EXPORT_FORMATS: ExtraFormatDescriptor[] = [
  {
    id: 'markdown',
    label: 'মার্কডাউন টেক্সট',
    extension: '.md',
    description: 'সব প্রশ্নপত্র ইউনিকোড টেক্সট আকারে — খোঁজা, পড়া, AI বা নোট অ্যাপে ব্যবহারের উপযোগী।',
    available: true,
  },
];
