// Urutan ukuran baku (kecil → besar). Dipakai untuk merapikan rincian ukuran
// baik yang diketik manual maupun hasil import Excel.

export type SizeRow = { size_label: string; qty: number };

// Urutan huruf baku. Varian penulisan dipetakan ke salah satu ini.
const LETTER_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "XXXXL", "XXXXXL"];

// Normalisasi label: "2xl" → "XXL", " all size " → "ALL SIZE", dst.
export function normalizeSize(raw: string): string {
  let s = String(raw ?? "").trim().toUpperCase();
  s = s.replace(/\s+/g, " ");
  const numX = s.match(/^([2-6])\s*XL$/); // 2XL, 3XL, ...
  if (numX) return "X".repeat(Number(numX[1])) + "L";
  if (s === "ALLSIZE" || s === "ALL-SIZE" || s === "FREE SIZE" || s === "FREESIZE") return "ALL SIZE";
  return s;
}

// Nilai urut untuk satu label. Angka diurut numerik; huruf pakai urutan baku;
// "ALL SIZE" & label tak dikenal ditaruh paling belakang.
function rank(label: string): [number, number, string] {
  const s = normalizeSize(label);
  const asNum = Number(s.replace(",", "."));
  if (s !== "" && !isNaN(asNum)) return [0, asNum, s]; // grup 0: numerik
  const idx = LETTER_ORDER.indexOf(s);
  if (idx >= 0) return [1, idx, s]; // grup 1: huruf baku
  if (s === "ALL SIZE") return [3, 0, s]; // grup 3: all size di akhir
  return [2, 0, s]; // grup 2: lain-lain, diurut alfabet
}

export function sortSizes<T extends { size_label: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ra = rank(a.size_label);
    const rb = rank(b.size_label);
    if (ra[0] !== rb[0]) return ra[0] - rb[0];
    if (ra[1] !== rb[1]) return ra[1] - rb[1];
    return ra[2].localeCompare(rb[2]);
  });
}

// Gabung duplikat (jumlahkan qty label yang sama) lalu urutkan.
export function mergeAndSort(rows: SizeRow[]): SizeRow[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const label = normalizeSize(r.size_label);
    if (!label) continue;
    const q = Math.max(0, Math.round(Number(r.qty) || 0));
    map.set(label, (map.get(label) ?? 0) + q);
  }
  const merged = Array.from(map, ([size_label, qty]) => ({ size_label, qty }));
  return sortSizes(merged);
}

export const totalQty = (rows: SizeRow[]) => rows.reduce((a, r) => a + (Number(r.qty) || 0), 0);
