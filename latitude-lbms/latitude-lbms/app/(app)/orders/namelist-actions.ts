"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeSize, sortRowsBySize } from "@/lib/sizes";

export type NameRow = {
  no?: number | null;
  nama: string;
  no_punggung?: string | null;
  size?: string | null;
  catatan?: string | null;
};

// Import daftar nama & ukuran (hasil baca Excel). REPLACE seluruh daftar order.
export async function importNameList(orderId: string, tipe: string, rows: NameRow[]) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak ditemukan." };

  const clean = (rows || [])
    .map((r, i) => ({
      order_id: orderId,
      no: r.no && Number(r.no) > 0 ? Number(r.no) : i + 1,
      nama: String(r.nama ?? "").trim(),
      no_punggung: r.no_punggung ? String(r.no_punggung).trim() : null,
      size: r.size ? normalizeSize(String(r.size)) : null,
      catatan: r.catatan ? String(r.catatan).trim() : null,
      tipe: tipe === "jersey" ? "jersey" : "patch",
    }))
    .filter((r) => r.nama || r.size);

  // RAPIKAN: urutkan dari ukuran terkecil → terbesar, lalu nomor urut ulang 1..N.
  const tidy = sortRowsBySize(clean).map((r, i) => ({ ...r, no: i + 1 }));

  const { error: delErr } = await supabase.from("order_name_list").delete().eq("order_id", orderId);
  if (delErr) return { error: delErr.message };

  if (tidy.length) {
    const { error } = await supabase.from("order_name_list").insert(tidy);
    if (error) return { error: error.message };
  }
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, count: tidy.length };
}

// RAPIKAN SEKARANG: baca daftar yang ada, urutkan ukuran kecil→besar, nomor ulang,
// lalu simpan. Semua kolom (no punggung, catatan, tipe) dipertahankan.
export async function tidyNameList(orderId: string) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak ditemukan." };
  const { data } = await supabase
    .from("order_name_list")
    .select("nama, size, no_punggung, catatan, tipe")
    .eq("order_id", orderId);
  const rows = (data ?? []) as any[];
  if (!rows.length) return { ok: true, count: 0 };

  const tidy = sortRowsBySize(rows).map((r, i) => ({
    order_id: orderId,
    no: i + 1,
    nama: r.nama,
    size: r.size ? normalizeSize(String(r.size)) : null,
    no_punggung: r.no_punggung ?? null,
    catatan: r.catatan ?? null,
    tipe: r.tipe ?? "patch",
  }));

  await supabase.from("order_name_list").delete().eq("order_id", orderId);
  const { error } = await supabase.from("order_name_list").insert(tidy);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, count: tidy.length };
}
