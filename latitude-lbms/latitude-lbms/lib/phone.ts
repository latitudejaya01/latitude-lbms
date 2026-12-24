// Normalisasi nomor HP Indonesia -> format 62xxxx (dipakai server & client).
export function normalizePhone(p?: string | null): string | null {
  if (!p) return null;
  let d = p.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("8")) d = "62" + d;
  d = d.replace(/\D/g, "");
  return d.length >= 9 ? d : null;
}
