"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createJob(orderId: string, deadline: string | null) {
  const supabase = createClient();
  const { error } = await supabase.from("production_jobs").insert({
    order_id: orderId,
    status: "berjalan",
    progress_pct: 0,
    qc: "belum",
    deadline,
  });
  if (error) return { error: error.message };
  revalidatePath("/production");
  return { ok: true };
}

export async function updateJob(jobId: string, formData: FormData) {
  const supabase = createClient();
  let progress = Number(formData.get("progress_pct") || 0);
  if (isNaN(progress)) progress = 0;
  progress = Math.max(0, Math.min(100, progress));
  const { error } = await supabase
    .from("production_jobs")
    .update({
      progress_pct: progress,
      status: String(formData.get("status") || "berjalan"),
      qc: String(formData.get("qc") || "belum"),
      current_stage: String(formData.get("current_stage") || "") || null,
      kendala: String(formData.get("kendala") || "") || null,
    })
    .eq("id", jobId);
  if (error) return { error: error.message };
  revalidatePath("/production");
  return { ok: true };
}
