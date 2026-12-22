export const rp = (n: number | null | undefined) =>
  "Rp " + Math.round(Number(n ?? 0)).toLocaleString("id-ID");

export const rpc = (n: number | null | undefined) => {
  const v = Number(n ?? 0);
  if (Math.abs(v) >= 1e9) return "Rp " + (v / 1e9).toFixed(1).replace(".", ",") + " M";
  if (Math.abs(v) >= 1e6) return "Rp " + (v / 1e6).toFixed(1).replace(".", ",") + " jt";
  if (Math.abs(v) >= 1e3) return "Rp " + Math.round(v / 1e3) + " rb";
  return "Rp " + v;
};

export const tgl = (s: string | null | undefined) => {
  if (!s) return "-";
  const d = new Date(s);
  if (isNaN(d.getTime())) return String(s);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};

// Angka ke kata (Bahasa Indonesia), untuk kuitansi. Contoh: 13500000 -> "tiga belas juta lima ratus ribu"
const SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
function tigaDigit(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return tigaDigit(n - 10).trim() + " belas";
  if (n < 100) return (SATUAN[Math.floor(n / 10)] + " puluh " + tigaDigit(n % 10)).trim();
  if (n < 200) return ("seratus " + tigaDigit(n - 100)).trim();
  if (n < 1000) return (SATUAN[Math.floor(n / 100)] + " ratus " + tigaDigit(n % 100)).trim();
  return "";
}
export function terbilang(num: number): string {
  let n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return "nol";
  const parts: string[] = [];
  const triliun = Math.floor(n / 1_000_000_000_000); n %= 1_000_000_000_000;
  const miliar = Math.floor(n / 1_000_000_000); n %= 1_000_000_000;
  const juta = Math.floor(n / 1_000_000); n %= 1_000_000;
  const ribu = Math.floor(n / 1000); n %= 1000;
  const sisa = n;
  if (triliun) parts.push(tigaDigit(triliun).trim() + " triliun");
  if (miliar) parts.push(tigaDigit(miliar).trim() + " miliar");
  if (juta) parts.push(tigaDigit(juta).trim() + " juta");
  if (ribu) parts.push((ribu === 1 ? "seribu" : tigaDigit(ribu).trim() + " ribu"));
  if (sisa) parts.push(tigaDigit(sisa).trim());
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

export const initials = (s: string) =>
  s.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
