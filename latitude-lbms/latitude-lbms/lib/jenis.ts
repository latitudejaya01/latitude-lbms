// Kategori/segmen customer.
export const KATEGORI_CUSTOMER = ["Sekolah", "Kampus", "Perusahaan", "Instansi", "Organisasi", "Komunitas", "UMKM", "Perorangan", "Lainnya"];

// Daftar jenis produk standar — dipakai form publik, size chart, dll.
export const JENIS_PRODUK = [
  "PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket",
  "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi", "Lainnya",
];

// Cocokkan nama produk order (bebas) ke salah satu jenis standar (untuk size chart).
export function matchJenis(productName: string | null | undefined): string | null {
  const p = (productName || "").toLowerCase().trim();
  if (!p) return null;
  // 1) cocok persis
  const exact = JENIS_PRODUK.find((j) => j.toLowerCase() === p);
  if (exact) return exact;
  // 2) jenis yang terkandung dalam nama produk → ambil yang PALING PANJANG (paling spesifik)
  let best: string | null = null, bestLen = 0;
  for (const j of JENIS_PRODUK) {
    const jl = j.toLowerCase();
    if (p.includes(jl) && jl.length > bestLen) { best = j; bestLen = jl.length; }
  }
  if (best) return best;
  // 3) fallback: nama produk terkandung dalam jenis
  return JENIS_PRODUK.find((j) => j.toLowerCase().includes(p)) ?? null;
}
