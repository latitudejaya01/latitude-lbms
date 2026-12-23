"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

export async function addVoucher(formData: FormData) {
  await requireProfile();
  const supabase = createClient();
  const kode = String(formData.get("kode") || "").trim().toUpperCase();
  const nilai = Number(formData.get("nilai") || 0);
  if (!kode) return { error: "Kode voucher wajib diisi." };
  if (!(nilai > 0)) return { error: "Nilai voucher wajib diisi." };
  const maxPakai = Number(formData.get("max_pakai") || 0);
  const { error } = await supabase.from("vouchers").insert({
    kode,
    tipe: String(formData.get("tipe") || "nominal"),
    nilai,
    max_pakai: maxPakai > 0 ? maxPakai : null,
    expired: String(formData.get("expired") || "") || null,
  });
  if (error) return { error: error.message.includes("duplicate") ? "Kode voucher sudah ada." : error.message };
  revalidatePath("/vouchers");
  return { ok: true };
}

export async function deleteVoucher(id: string) {
  await requireProfile();
  const supabase = createClient();
  const { error } = await supabase.from("vouchers").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/vouchers");
  return { ok: true };
}

export async function toggleVoucher(id: string, aktif: boolean) {
  await requireProfile();
  const supabase = createClient();
  await supabase.from("vouchers").update({ aktif }).eq("id", id);
  revalidatePath("/vouchers");
  return { ok: true };
}

// Terapkan voucher ke sebuah order → set diskon order + tambah pemakaian.
export async function applyVoucherToOrder(orderId: string, kode: string) {
  await requireProfile();
  const supabase = createClient();
  const k = String(kode || "").trim().toUpperCase();
  if (!k) return { error: "Masukkan kode voucher." };

  const { data: v } = await supabase.from("vouchers").select("*").eq("kode", k).maybeSingle();
  if (!v) return { error: "Voucher tidak ditemukan." };
  if (!v.aktif) return { error: "Voucher tidak aktif." };
  if (v.expired && v.expired < new Date().toISOString().slice(0, 10)) return { error: "Voucher sudah kedaluwarsa." };
  if (v.max_pakai && v.terpakai >= v.max_pakai) return { error: "Kuota voucher sudah habis." };

  const { data: ord } = await supabase.from("orders").select("total").eq("id", orderId).maybeSingle();
  const total = Number((ord as any)?.total ?? 0);
  const diskon = v.tipe === "persen" ? Math.round(total * Number(v.nilai) / 100) : Math.min(Number(v.nilai), total);

  const { error } = await supabase.from("orders").update({ discount: diskon }).eq("id", orderId);
  if (error) return { error: error.message };
  await supabase.from("vouchers").update({ terpakai: Number(v.terpakai ?? 0) + 1 }).eq("id", v.id);
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, diskon };
}
