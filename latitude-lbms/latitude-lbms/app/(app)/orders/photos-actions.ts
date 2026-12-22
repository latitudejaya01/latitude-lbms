"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "aftersales";

// Catat foto yang sudah diupload ke Storage (upload file terjadi di browser).
export async function addOrderPhoto(orderId: string, path: string, caption: string) {
  const supabase = createClient();
  if (!orderId || !path) return { error: "Data foto tidak lengkap." };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase.from("order_photos").insert({
    order_id: orderId,
    path,
    caption: caption?.trim() || null,
    created_by: user?.id ?? null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

// Hapus foto: buang file di Storage + baris di tabel.
export async function deleteOrderPhoto(id: string, orderId: string, path: string) {
  const supabase = createClient();
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  const { error } = await supabase.from("order_photos").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}
