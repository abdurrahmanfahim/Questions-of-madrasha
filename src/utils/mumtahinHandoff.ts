// মুমতাহিনে পেপার পাঠানো। মুমতাহিনে `/import/paper` পেজ ডিপ্লয় হওয়ার পর true করুন।
export const MUMTAHIN_IMPORT_ENABLED = false;

const MUMTAHIN_URL = "https://mumtahin.pages.dev";

const toB64Url = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function encode(obj: unknown) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== "function") return `j.${toB64Url(json)}`;
  const stream = new Blob([json as BlobPart]).stream().pipeThrough(new CompressionStream("deflate"));
  return `z.${toB64Url(new Uint8Array(await new Response(stream).arrayBuffer()))}`;
}

// একই পেপারের id সবসময় একই, তাই দুবার পাঠালেও চেনা যায়
async function stableId(text: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return "mk-" + [...new Uint8Array(hash)].slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function buildPaperUrl(jsonPath: string) {
  const res = await fetch(encodeURI(jsonPath));
  if (!res.ok) throw new Error("প্রশ্নপত্রের ফাইল পাওয়া যায়নি");
  const { title, blocks } = (await res.json()).papers[0];
  const paper = { title, blocks };
  const id = await stableId(JSON.stringify(paper));
  const data = await encode({ v: 1, id, paper });
  if (data.length > 60000) throw new Error("প্রশ্নপত্রটি লিংকে পাঠানোর জন্য বড়");
  return `${MUMTAHIN_URL}/import/paper#d=${data}`;
}

export async function openInMumtahin(jsonPath: string) {
  const tab = window.open("about:blank", "_blank"); // ক্লিকের সাথে সাথেই
  if (!tab) throw new Error("পপ-আপ চালু করুন");
  tab.opener = null;
  try {
    tab.location.href = await buildPaperUrl(jsonPath);
  } catch (err) {
    tab.close();
    throw err;
  }
}
