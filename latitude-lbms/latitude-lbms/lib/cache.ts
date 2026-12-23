// Cache sederhana di memori (per instance server) dengan masa simpan singkat.
// Dipakai HANYA untuk data global yang sama bagi semua user (pengaturan perusahaan,
// katalog produk). JANGAN dipakai untuk data per-user / keuangan / order.
type Entry = { exp: number; val: unknown };
const store = new Map<string, Entry>();

export async function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.val as T;
  const val = await fn();
  store.set(key, { exp: Date.now() + ttlMs, val });
  return val;
}

export function clearMemo(key?: string) {
  if (key) store.delete(key);
  else store.clear();
}
