"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addProspect(formData: FormData) {
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  if (!nama) return { error: "Nama prospek wajib diisi." };
  const { error } = await supabase.from("prospects").insert({
    nama,
    tipe: String(formData.get("tipe") || "kampus"),
    kontak: String(formData.get("kontak") || "") || null,
    status: String(formData.get("status") || "baru"),
    next_followup: String(formData.get("next_followup") || "") || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/marketing");
  return { ok: true };
}

export async function updateProspectStatus(id: string, status: string) {
  const supabase = createClient();
  const { error } = await supabase.from("prospects").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/marketing");
  return { ok: true };
}

export async function deleteProspect(id: string) {
  const supabase = createClient();
  if (!id) return { error: "Data tidak valid." };
  const { error } = await supabase.from("prospects").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/marketing");
  return { ok: true };
}

export async function updateCampaign(id: string, formData: FormData) {
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  if (!id || !nama) return { error: "Nama kampanye wajib diisi." };
  const { error } = await supabase.from("marketing_campaigns").update({
    nama,
    channel: String(formData.get("channel") || "") || null,
    budget: Number(formData.get("budget") || 0),
    status: String(formData.get("status") || "berjalan"),
    start_date: String(formData.get("start_date") || "") || null,
    end_date: String(formData.get("end_date") || "") || null,
  }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/marketing");
  return { ok: true };
}

export async function deleteCampaign(id: string) {
  const supabase = createClient();
  if (!id) return { error: "Data tidak valid." };
  const { error } = await supabase.from("marketing_campaigns").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/marketing");
  return { ok: true };
}

export async function addCampaign(formData: FormData) {
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  if (!nama) return { error: "Nama kampanye wajib diisi." };
  const { error } = await supabase.from("marketing_campaigns").insert({
    nama,
    channel: String(formData.get("channel") || "") || null,
    budget: Number(formData.get("budget") || 0),
    status: String(formData.get("status") || "berjalan"),
    start_date: String(formData.get("start_date") || "") || null,
    end_date: String(formData.get("end_date") || "") || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/marketing");
  return { ok: true };
}
