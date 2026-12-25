"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "designs";

// Hapus 1 file mentahan customer: buang file di Storage + baris di tabel.
export async function deleteOrderDesign(id: string, orderId: string, path: string) {
  const supabase = createClient();
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  const { error } = await supabase.from("order_designs").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

// Admin upload mentahan sendiri (mis. customer belum kirim). File sudah di Storage.
export async function addOrderDesign(orderId: string, path: string, filename: string) {
  const supabase = createClient();
  if (!orderId || !path) return { error: "Data file tidak lengkap." };
  const { error } = await supabase.from("order_designs").insert({
    order_id: orderId, path, filename: filename?.trim() || null, source: "admin",
  });
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

// Simpan/ubah keterangan 1 foto desain.
export async function updateDesignNote(id: string, orderId: string, note: string) {
  const supabase = createClient();
  if (!id) return { error: "Data desain tidak valid." };
  const { error } = await supabase.from("order_designs").update({ note: note?.trim() || null }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

// Simpan 1 slot logo (upsert by order+slot): gambar (opsional) + keterangan.
export async function saveOrderLogo(orderId: string, slot: number, path: string | null, keterangan: string) {
  const supabase = createClient();
  if (!orderId || !slot) return { error: "Slot tidak valid." };
  const { error } = await supabase
    .from("order_logos")
    .upsert(
      { order_id: orderId, slot, path: path || null, keterangan: keterangan?.trim() || null, updated_at: new Date().toISOString() },
      { onConflict: "order_id,slot" }
    );
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

// Kosongkan slot logo: hapus gambar di Storage + baris slot.
export async function clearOrderLogo(orderId: string, slot: number, path: string | null) {
  const supabase = createClient();
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  const { error } = await supabase.from("order_logos").delete().eq("order_id", orderId).eq("slot", slot);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}
