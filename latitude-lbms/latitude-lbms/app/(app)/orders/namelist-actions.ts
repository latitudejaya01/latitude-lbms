"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeSize, sortRowsBySize, mergeAndSort, type SizeRow } from "@/lib/sizes";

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

// Simpan REKAP ukuran (jumlah per size) tingkat order — REPLACE semua.
export async function saveSizeRecap(orderId: string, rows: SizeRow[]) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak ditemukan." };
  const clean = mergeAndSort(rows || []).filter((r) => r.qty > 0).map((r) => ({ order_id: orderId, size_label: r.size_label, qty: r.qty }));
  const { error: delErr } = await supabase.from("order_size_recap").delete().eq("order_id", orderId);
  if (delErr) return { error: delErr.message };
  if (clean.length) {
    const { error } = await supabase.from("order_size_recap").insert(clean);
    if (error) return { error: error.message };
  }
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, count: clean.length, total: clean.reduce((a, r) => a + r.qty, 0) };
}

export async function clearSizeRecap(orderId: string) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak ditemukan." };
  const { error } = await supabase.from("order_size_recap").delete().eq("order_id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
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
