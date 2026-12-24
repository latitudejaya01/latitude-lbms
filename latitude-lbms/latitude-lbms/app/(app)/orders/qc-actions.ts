"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function saveQc(
  orderId: string,
  data: { checklist: { label: string; ok: boolean }[]; status: string; note: string }
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  const { error } = await supabase.from("orders").update({
    qc_checklist: data.checklist,
    qc_status: data.status,
    qc_note: data.note || null,
    qc_checked_at: new Date().toISOString(),
  }).eq("id", orderId);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}
