"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

export async function addVendor(formData: FormData) {
  await requireProfile();
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  if (!nama) return { error: "Nama vendor wajib diisi." };
  const { error } = await supabase.from("vendors").insert({
    nama,
    whatsapp: String(formData.get("whatsapp") || "").trim() || null,
    spesialisasi: String(formData.get("spesialisasi") || "").trim() || null,
    kota: String(formData.get("kota") || "").trim() || null,
    catatan: String(formData.get("catatan") || "").trim() || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/vendors");
  return { ok: true };
}

export async function deleteVendor(id: string) {
  await requireProfile();
  const supabase = createClient();
  const { error } = await supabase.from("vendors").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/vendors");
  return { ok: true };
}

export async function updateVendor(id: string, formData: FormData) {
  await requireProfile();
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  if (!id || !nama) return { error: "Nama vendor wajib diisi." };
  const { error } = await supabase.from("vendors").update({
    nama,
    whatsapp: String(formData.get("whatsapp") || "").trim() || null,
    spesialisasi: String(formData.get("spesialisasi") || "").trim() || null,
    kota: String(formData.get("kota") || "").trim() || null,
    catatan: String(formData.get("catatan") || "").trim() || null,
  }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/vendors");
  return { ok: true };
}

export async function addVendorPayment(formData: FormData) {
  await requireProfile();
  const supabase = createClient();
  const vendor_id = String(formData.get("vendor_id") || "");
  const amount = Number(formData.get("amount") || 0);
  if (!vendor_id || !(amount > 0)) return { error: "Vendor & jumlah wajib diisi." };
  const { error } = await supabase.from("vendor_payments").insert({
    vendor_id,
    order_id: String(formData.get("order_id") || "") || null,
    amount,
    note: String(formData.get("note") || "").trim() || null,
    paid_at: String(formData.get("paid_at") || "") || undefined,
  });
  if (error) return { error: error.message };
  revalidatePath("/vendors");
  return { ok: true };
}

// Tetapkan vendor yang mengerjakan sebuah order (dari detail order).
export async function assignOrderVendor(orderId: string, vendorId: string | null) {
  await requireProfile();
  const supabase = createClient();
  const { error } = await supabase.from("orders").update({ vendor_id: vendorId || null }).eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}
