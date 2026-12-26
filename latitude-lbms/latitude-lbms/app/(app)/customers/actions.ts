"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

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
  const { data: ins, error } = await supabase.from("customers").insert({ customer_code: code, ...payload(formData) }).select("id").single();
  if (error) return { error: error.message };
  await applyKategori(supabase, ins?.id, formData); // toleran (kolom baru 0018)
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateCustomer(id: string, formData: FormData) {
  const supabase = createClient();
  const { error } = await supabase.from("customers").update(payload(formData)).eq("id", id);
  if (error) return { error: error.message };
  await applyKategori(supabase, id, formData);
  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  return { ok: true };
}

// Set kategori terpisah & toleran: kalau kolom belum ada (0018 belum jalan), diabaikan tanpa error.
async function applyKategori(supabase: ReturnType<typeof createClient>, id: string | undefined, formData: FormData) {
  const kategori = String(formData.get("kategori") || "").trim() || null;
  if (!id) return;
  await supabase.from("customers").update({ kategori }).eq("id", id);
}

export async function deleteCustomer(id: string) {
  const supabase = createClient();
  // Cegah hapus jika masih punya order (relasi terkunci di database)
  const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("customer_id", id);
  if ((count ?? 0) > 0) {
    return { error: `Customer ini masih punya ${count} order. Hapus atau pindahkan order-nya dulu, baru customer bisa dihapus.` };
  }
  const { data: cust } = await supabase.from("customers").select("nama_pic, instansi").eq("id", id).single();
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) {
    if (error.message.includes("foreign key") || error.code === "23503") {
      return { error: "Customer masih dipakai di data lain (order/interaksi). Hapus data terkait dulu." };
    }
    return { error: error.message };
  }
  await logActivity("hapus", "customer", `${cust?.instansi ?? cust?.nama_pic ?? "Customer"} dihapus`);
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { ok: true };
}

// Set/ubah/hapus "Marketing (project dari siapa)" untuk SEMUA order milik customer ini.
// Dipakai dari Customer & CRM agar langsung masuk laporan Kinerja Sales.
export async function setCustomerMarketing(customerId: string, value: string) {
  const supabase = createClient();
  const v = String(value || "").trim() || null;
  // Simpan di level customer (toleran bila kolom marketing belum dibuat / migration 0030 belum jalan)
  const custRes = await supabase.from("customers").update({ marketing: v }).eq("id", customerId);
  const colMissing = custRes.error && /marketing|column|schema cache/i.test(custRes.error.message || "");
  if (custRes.error && !colMissing) return { error: custRes.error.message };
  // Sebarkan ke semua order customer ini agar masuk laporan Kinerja Sales
  const { error: ordErr } = await supabase.from("orders").update({ admin_marketing: v }).eq("customer_id", customerId);
  if (ordErr) return { error: ordErr.message };
  await logActivity("ubah", "marketing customer", v ? `Marketing: ${v}` : "Marketing dikosongkan");
  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/customers");
  revalidatePath("/orders");
  revalidatePath("/sales-performance");
  return { ok: true, colMissing: !!colMissing };
}
