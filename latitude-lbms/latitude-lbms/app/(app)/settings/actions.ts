"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { clearMemo } from "@/lib/cache";

export async function saveCompany(formData: FormData) {
  const profile = await requireProfile();
  if (profile.role !== "owner") return { error: "Hanya Owner yang dapat mengubah pengaturan." };

  const supabase = createClient();
  const val = (k: string) => {
    const v = String(formData.get(k) ?? "").trim();
    return v === "" ? null : v;
  };

  const { error } = await supabase
    .from("company_settings")
    .update({
      nama: val("nama") ?? "Latitude Project",
      tagline: val("tagline"),
      alamat: val("alamat"),
      kota: val("kota"),
      kontak: val("kontak"),
      email: val("email"),
      instagram: val("instagram"),
      bank_name: val("bank_name"),
      bank_no: val("bank_no"),
      bank_atasnama: val("bank_atasnama"),
      signup_code: val("signup_code"),
      target_bulanan: Number(formData.get("target_bulanan") || 0),
      komisi_persen: Number(formData.get("komisi_persen") || 0),
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) return { error: error.message };
  clearMemo("company-settings");
  revalidatePath("/settings");
  revalidatePath("/print/wo", "layout");
  revalidatePath("/print/invoice", "layout");
  return { ok: true };
}
