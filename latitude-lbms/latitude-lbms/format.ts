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

export const initials = (s: string) =>
  s.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
