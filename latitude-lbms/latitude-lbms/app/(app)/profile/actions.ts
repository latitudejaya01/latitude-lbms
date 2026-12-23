"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateMyName(formData: FormData) {
  const supabase = createClient();
  const full_name = String(formData.get("full_name") || "").trim();
  if (!full_name) return { error: "Nama tidak boleh kosong." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sesi tidak ditemukan." };
  const { error } = await supabase.from("profiles").update({ full_name }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true };
}
