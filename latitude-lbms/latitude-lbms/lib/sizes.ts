// Merapikan & mengurutkan ukuran (kecil → besar), tahan terhadap input berantakan:
// huruf kecil, "2XL", "Medium", "Kecil/Besar", "All Size", ukuran angka (28/30/M L),
// bahkan berembel ("L panjang", "M anak"). Semua fungsi AMAN — tidak pernah error;
// input tak dikenal ditaruh di belakang, bukan bikin crash.

export type SizeRow = { size_label: string; qty: number };

// Urutan huruf baku (kecil → besar).
const LETTER_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "XXXXL", "XXXXXL", "XXXXXXL"];

// Varian penulisan → label baku.
const WORD_MAP: Record<string, string> = {
  "EXTRA SMALL": "XS", "X SMALL": "XS", "XSMALL": "XS", "EXTRASMALL": "XS",
  "SMALL": "S", "KECIL": "S",
  "MEDIUM": "M", "SEDANG": "M", "MED": "M",
  "LARGE": "L", "BESAR": "L",
  "EXTRA LARGE": "XL", "X LARGE": "XL", "XLARGE": "XL", "EXTRALARGE": "XL",
  "DOUBLE XL": "XXL", "DOUBLE L": "XXL", "DOUBLE EXTRA LARGE": "XXL",
  "TRIPLE XL": "XXXL", "TRIPLE EXTRA LARGE": "XXXL",
  "ALL SIZE": "ALL SIZE", "ALLSIZE": "ALL SIZE", "ALL-SIZE": "ALL SIZE",
  "ONE SIZE": "ALL SIZE", "ONESIZE": "ALL SIZE", "FREE SIZE": "ALL SIZE",
  "FREESIZE": "ALL SIZE", "FREE": "ALL SIZE", "OS": "ALL SIZE",
};

// Normalisasi label: rapikan spasi/kapital, "2xl" → "XXL", "medium" → "M", dst.
export function normalizeSize(raw: string): string {
  let s = String(raw ?? "").trim().toUpperCase().replace(/\s+/g, " ");
  if (!s) return "";
  if (WORD_MAP[s]) return WORD_MAP[s];
  const numX = s.match(/^([2-9])\s*X\s*L$/); // 2XL, 3 XL, 4XL, ...
  if (numX) return "X".repeat(Number(numX[1])) + "L";
  return s;
}

const num = (s: string) => { const n = Number(s.replace(",", ".")); return /[0-9]/.test(s) && !isNaN(n) ? n : NaN; };

// Kunci urut: [grup, nilai, label]. Grup 0 angka, 1 huruf baku, 2 lain, 3 all-size, 9 kosong.
function rank(label: string): [number, number, string] {
  const s = normalizeSize(label);
  if (!s) return [9, 0, ""];
  const n = num(s);
  if (!isNaN(n)) return [0, n, s];                 // angka murni: 28, 30, 32
  const idx = LETTER_ORDER.indexOf(s);
  if (idx >= 0) return [1, idx * 10, s];            // huruf baku
  if (s === "ALL SIZE") return [3, 0, s];
  // berembel ("L PANJANG", "30 CM", "M ANAK"): ambil token pertama
  const first = s.split(/[ ,/\-]+/)[0];
  if (first && first !== s) {
    const fn = num(first);
    if (!isNaN(fn)) return [0, fn, s];
    const fi = LETTER_ORDER.indexOf(normalizeSize(first));
    if (fi >= 0) return [1, fi * 10 + 1, s];        // tepat setelah huruf murni-nya
  }
  return [2, 0, s];                                 // tak dikenal → alfabet, di belakang
}

// Bandingkan dua label ukuran (untuk sort apa pun).
// Apakah sebuah token memang sebuah ukuran (angka, huruf baku, atau all size)?
export function isKnownSize(raw: string): boolean {
  const s = normalizeSize(raw);
  if (!s) return false;
  if (!isNaN(num(s))) return true;
  if (LETTER_ORDER.includes(s)) return true;
  return s === "ALL SIZE";
}

export function compareSizeLabel(a: string, b: string): number {
  const ra = rank(a), rb = rank(b);
  if (ra[0] !== rb[0]) return ra[0] - rb[0];
  if (ra[1] !== rb[1]) return ra[1] - rb[1];
  return ra[2].localeCompare(rb[2]);
}

export function sortSizes<T extends { size_label: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => compareSizeLabel(a.size_label, b.size_label));
}

// Urutkan daftar baris per-orang berdasarkan ukuran (kecil → besar), stabil.
export function sortRowsBySize<T extends { size?: string | null }>(rows: T[]): T[] {
  return rows
    .map((r, i) => ({ r, i }))
    .sort((x, y) => {
      const c = compareSizeLabel(x.r.size ?? "", y.r.size ?? "");
      return c !== 0 ? c : x.i - y.i; // stabil: jaga urutan asli untuk ukuran sama
    })
    .map((x) => x.r);
}

// Gabung duplikat (jumlahkan qty label sama) lalu urutkan.
export function mergeAndSort(rows: SizeRow[]): SizeRow[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const label = normalizeSize(r.size_label);
    if (!label) continue;
    const q = Math.max(0, Math.round(Number(r.qty) || 0));
    map.set(label, (map.get(label) ?? 0) + q);
  }
  return sortSizes(Array.from(map, ([size_label, qty]) => ({ size_label, qty })));
}

export const totalQty = (rows: SizeRow[]) => rows.reduce((a, r) => a + (Number(r.qty) || 0), 0);
