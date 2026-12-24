"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function markFollowUp(
  id: string,
  opts: { status?: string | null; nextDate?: string | null; note?: string | null }
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  const patch: Record<string, any> = { last_follow_up: new Date().toISOString() };
  if (opts.status) patch.status = opts.status;
  if (opts.nextDate !== undefined) patch.next_follow_up = opts.nextDate || null;
  if (opts.note !== undefined) patch.follow_up_note = opts.note || null;

  const { error } = await supabase.from("customers").update(patch).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/follow-up");
  revalidatePath("/customers");
  return { ok: true };
}
