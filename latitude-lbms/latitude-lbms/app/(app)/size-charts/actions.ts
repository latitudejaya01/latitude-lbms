"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

const BUCKET = "designs";

// Simpan 1 size chart pustaka (upsert by jenis): gambar (opsional) + keterangan.
export async function saveSizeChart(jenis: string, path: string | null, keterangan: string) {
  await requireProfile();
  const supabase = createClient();
  if (!jenis) return { error: "Jenis tidak valid." };
  const { error } = await supabase
    .from("size_charts")
    .upsert(
      { jenis, path: path || null, keterangan: keterangan?.trim() || null, updated_at: new Date().toISOString() },
      { onConflict: "jenis" }
    );
  if (error) return { error: error.message };
  revalidatePath("/size-charts");
  return { ok: true };
}

// Kosongkan size chart pustaka: hapus gambar + baris.
export async function clearSizeChart(jenis: string, path: string | null) {
  await requireProfile();
  const supabase = createClient();
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  const { error } = await supabase.from("size_charts").delete().eq("jenis", jenis);
  if (error) return { error: error.message };
  revalidatePath("/size-charts");
  return { ok: true };
}

// Override size chart khusus 1 order (menggantikan pustaka saat cetak WO).
export async function saveOrderSizeChart(orderId: string, path: string | null, note: string) {
  await requireProfile();
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak valid." };
  const { error } = await supabase
    .from("orders")
    .update({ size_chart_path: path || null, size_chart_note: note?.trim() || null })
    .eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

// Hapus override order (kembali pakai pustaka).
export async function clearOrderSizeChart(orderId: string, path: string | null) {
  await requireProfile();
  const supabase = createClient();
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  const { error } = await supabase.from("orders").update({ size_chart_path: null, size_chart_note: null }).eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}
