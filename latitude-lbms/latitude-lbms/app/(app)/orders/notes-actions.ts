"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Tambah catatan: produksi / komplain / catatan bebas
export async function addOrderNote(formData: FormData) {
  const supabase = createClient();
  const order_id = String(formData.get("order_id") || "");
  const kind = String(formData.get("kind") || "catatan");
  const body = String(formData.get("body") || "").trim();
  const tindakan = String(formData.get("tindakan") || "").trim();
  if (!order_id || !body) return { error: "Isi catatan wajib diisi." };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("order_notes").insert({
    order_id,
    kind,
    body,
    tindakan: tindakan || null,
    status: kind === "komplain" ? "proses" : "selesai",
    created_by: user?.id ?? null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/orders/${order_id}`);
  return { ok: true };
}

// Ubah status komplain: proses <-> selesai
export async function setNoteStatus(id: string, order_id: string, status: string) {
  const supabase = createClient();
  const { error } = await supabase.from("order_notes").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${order_id}`);
  return { ok: true };
}

export async function deleteOrderNote(id: string, order_id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("order_notes").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${order_id}`);
  return { ok: true };
}
