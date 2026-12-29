/**
 * মাখযানুল আসইলাহ — প্রশ্নপত্র আপলোড ও Google Drive অটো-স্ট্রাকচার স্ক্রিপ্ট
 *
 * সেটআপ:
 * ১) Google Drive-এ "মখযানুল আসইলাহ জমাকৃত প্রশ্ন" নামে একটি ফোল্ডার তৈরি করুন এবং তার ID নিচে ROOT_FOLDER_ID-এ বসান।
 * ২) একটি Google Sheet খুলে Extensions → Apps Script-এ এই পুরো কোডটি পেস্ট করে সেভ করুন।
 * ৩) Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone সিলেক্ট করে Deploy করুন।
 * ৪) প্রাপ্ত Web App URL-টি অ্যাপের VITE_QUESTION_UPLOAD_URL এনভায়রনমেন্ট ভ্যারিয়েবলে বসিয়ে দিন।
 */

const ROOT_FOLDER_ID = 'REPLACE_WITH_YOUR_GOOGLE_DRIVE_FOLDER_ID';
const SHEET_NAME = 'জমাকৃত প্রশ্নপত্র';
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_MIME = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
};

// সবার মিলিয়ে সর্বোচ্চ কতটি আপলোড (স্প্যামে Drive ভরে যাওয়া ঠেকাতে)
const HOURLY_LIMIT = 30;
const DAILY_LIMIT = 100;

function takeUploadSlot() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const now = new Date().toISOString();
    const read = (key, period) => {
      const [saved, count] = String(props.getProperty(key) || '').split('|');
      return saved === period ? Number(count) : 0;
    };
    const day = now.slice(0, 10);
    const hour = now.slice(0, 13);
    const daily = read('daily', day);
    const hourly = read('hourly', hour);
    if (daily >= DAILY_LIMIT || hourly >= HOURLY_LIMIT) return false;
    props.setProperty('daily', day + '|' + (daily + 1));
    props.setProperty('hourly', hour + '|' + (hourly + 1));
    return true;
  } finally {
    lock.releaseLock();
  }
}

function sanitizeSegment(raw, fallback) {
  const cleaned = String(raw || '')
    .replace(/\.\./g, '')
    .replace(/[\/\\:*?"<>|\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned || fallback;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function hasValidMagicBytes(bytes, ext) {
  if (!bytes || bytes.length < 8) return false;
  // Convert signed Java bytes (-128..127) to unsigned (0..255)
  const b = (i) => (bytes[i] < 0 ? bytes[i] + 256 : bytes[i]);

  if (ext === 'pdf') {
    // %PDF-
    return b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46 && b(4) === 0x2d;
  }
  if (ext === 'jpg') {
    // FF D8 FF
    return b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff;
  }
  if (ext === 'png') {
    // 89 50 4E 47
    return b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47;
  }
  return false;
}

function getOrCreateSubfolder(parent, name) {
  const iter = parent.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parent.createFolder(name);
}

function buildUniqueFileName(folder, baseName, ext) {
  let candidate = baseName + '.' + ext;
  let counter = 2;
  while (folder.getFilesByName(candidate).hasNext() && counter < 200) {
    candidate = baseName + ' (' + counter + ').' + ext;
    counter++;
  }
  return candidate;
}

function ensureSheetHeader(sheet) {
  if (sheet.getLastRow() > 0) return;
  sheet.appendRow([
    'তারিখ ও সময়',
    'বোর্ড',
    'জামাত / শ্রেণী',
    'কিতাব / বিষয়',
    'সাল',
    'ফাইলের নাম',
    'ধরন',
    'সাইজ (KB)',
    'Drive ফোল্ডার পথ',
    'Drive ফাইল লিংক',
    'অবদানকারীর নাম',
    'যোগাযোগ',
    'মন্তব্য',
    'স্ট্যাটাস',
  ]);
  sheet.setFrozenRows(1);
}

function doGet() {
  return jsonResponse({ ok: true, service: 'makhzanul-question-upload' });
}

function doPost(e) {
  try {
    if (!ROOT_FOLDER_ID || ROOT_FOLDER_ID === 'REPLACE_WITH_YOUR_GOOGLE_DRIVE_FOLDER_ID') {
      return jsonResponse({
        ok: false,
        error: 'Apps Script-এ ROOT_FOLDER_ID এখনো সেট করা হয়নি।',
      });
    }

    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!rawBody) {
      return jsonResponse({ ok: false, error: 'কোনো ডেটা পাওয়া যায়নি।' });
    }

    const payload = JSON.parse(rawBody);

    // Honeypot check to silently drop automated spam submissions
    if (payload.website && String(payload.website).trim() !== '') {
      return jsonResponse({ ok: true, savedPath: '', fileName: '' });
    }

    const board = sanitizeSegment(payload.board, '');
    const jamat = sanitizeSegment(payload.jamat, '');
    const book = sanitizeSegment(payload.book, '');
    const year = sanitizeSegment(payload.year, '');
    const mimeType = String(payload.mimeType || '').toLowerCase().trim();
    const base64Data = String(payload.fileBase64 || '').trim();

    if (!board || !jamat || !book || !year) {
      return jsonResponse({
        ok: false,
        error: 'বোর্ড, জামাত, কিতাব এবং সাল অবশ্যই পূরণ করতে হবে।',
      });
    }

    const ext = ALLOWED_MIME[mimeType];
    if (!ext) {
      return jsonResponse({
        ok: false,
        error: 'শুধুমাত্র PDF, JPG অথবা PNG ফাইল গ্রহণযোগ্য।',
      });
    }

    if (!base64Data) {
      return jsonResponse({ ok: false, error: 'ফাইল পাওয়া যায়নি।' });
    }

    const bytes = Utilities.base64Decode(base64Data);
    if (!bytes || bytes.length === 0) {
      return jsonResponse({ ok: false, error: 'ফাইলটি খালি বা নষ্ট।' });
    }
    if (bytes.length > MAX_BYTES) {
      return jsonResponse({
        ok: false,
        error: 'ফাইলের সাইজ ১৫ MB-এর বেশি হতে পারবে না।',
      });
    }
    if (!hasValidMagicBytes(bytes, ext)) {
      return jsonResponse({
        ok: false,
        error: 'ফাইলটির ভেতরের ফরম্যাট সঠিক PDF/JPG/PNG নয়।',
      });
    }

    if (!takeUploadSlot()) {
      return jsonResponse({ ok: false, error: 'এই মুহূর্তে অনেক ফাইল জমা পড়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।' });
    }

    // Create structured Drive folders: ROOT / বোর্ড / জামাত / কিতাব
    const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const boardFolder = getOrCreateSubfolder(rootFolder, board);
    const jamatFolder = getOrCreateSubfolder(boardFolder, jamat);
    const bookFolder = getOrCreateSubfolder(jamatFolder, book);

    const baseName = year + ' - ' + book;
    const finalFileName = buildUniqueFileName(bookFolder, baseName, ext);
    const savedPath = board + ' / ' + jamat + ' / ' + book + ' / ' + finalFileName;

    const blob = Utilities.newBlob(bytes, mimeType, finalFileName);
    const createdFile = bookFolder.createFile(blob);
    const fileUrl = createdFile.getUrl();
    const sizeKb = Math.round(bytes.length / 1024);

    // Log submission row into connected Google Sheet for review
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss) {
      let sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
      ensureSheetHeader(sheet);
      sheet.appendRow([
        new Date(),
        board,
        jamat,
        book,
        year,
        finalFileName,
        ext.toUpperCase(),
        sizeKb,
        savedPath,
        fileUrl,
        sanitizeSegment(payload.contributorName, '—'),
        sanitizeSegment(payload.contributorContact, '—'),
        sanitizeSegment(payload.notes, '—'),
        'পর্যালোচনার অপেক্ষায়',
      ]);
    }

    return jsonResponse({
      ok: true,
      savedPath: savedPath,
      fileName: finalFileName,
      fileUrl: fileUrl,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'সার্ভারে সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
    });
  }
}
