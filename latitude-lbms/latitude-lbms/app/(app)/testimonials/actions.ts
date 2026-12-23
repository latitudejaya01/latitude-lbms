"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

export async function setTestimonialApproved(id: string, approved: boolean) {
  await requireProfile();
  const supabase = createClient();
  const { error } = await supabase.from("testimonials").update({ approved }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/testimonials");
  revalidatePath("/katalog");
  return { ok: true };
}

export async function deleteTestimonial(id: string) {
  await requireProfile();
  const supabase = createClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/testimonials");
  return { ok: true };
}
