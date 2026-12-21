"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function payload(formData: FormData) {
  const potensi = Number(formData.get("potensi_value") || 0);
  return {
    nama_pic: String(formData.get("nama_pic") || "").trim(),
    instansi: String(formData.get("instansi") || "") || null,
    whatsapp: String(formData.get("whatsapp") || "") || null,
    instagram: String(formData.get("instagram") || "") || null,
    lokasi: String(formData.get("lokasi") || "") || null,
    source: String(formData.get("source") || "") || null,
    produk_minat: String(formData.get("produk_minat") || "") || null,
    potensi_value: isNaN(potensi) ? 0 : potensi,
    status: String(formData.get("status") || "lead"),
  };
}

export async function addCustomer(formData: FormData) {
  const supabase = createClient();
  const { count } = await supabase.from("customers").select("id", { count: "exact", head: true });
  const code = "CUST-" + String((count ?? 0) + 1).padStart(3, "0");
  const { error } = await supabase.from("customers").insert({ customer_code: code, ...payload(formData) });
  if (error) return { error: error.message };
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateCustomer(id: string, formData: FormData) {
  const supabase = createClient();
  const { error } = await supabase.from("customers").update(payload(formData)).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  return { ok: true };
}

export async function deleteCustomer(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/customers");
  redirect("/customers");
}
