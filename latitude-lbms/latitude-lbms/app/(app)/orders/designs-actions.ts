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
