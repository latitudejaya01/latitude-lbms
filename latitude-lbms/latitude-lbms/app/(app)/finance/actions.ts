"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

export async function addPayment(formData: FormData) {
  const supabase = createClient();
  const order_id = String(formData.get("order_id") || "");
  const amount = Number(formData.get("amount") || 0);
  const type = String(formData.get("type") || "dp");
  const method = String(formData.get("method") || "transfer");
  const paid_at = String(formData.get("paid_at") || new Date().toISOString().slice(0, 10));
  const notes = String(formData.get("notes") || "").trim() || null;
  if (!order_id || !amount) return { error: "Order & nominal wajib diisi." };

  const { error } = await supabase.from("payments").insert({
    order_id,
    type,
    amount,
    method,
    paid_at,
    notes,
  });
  if (error) return { error: error.message };
  await logActivity("bayar", "pembayaran", `${type.toUpperCase()} Rp ${amount.toLocaleString("id-ID")}`);
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  revalidatePath(`/orders/${order_id}`);
  return { ok: true };
}

export async function deletePayment(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) return { error: error.message };
  await logActivity("hapus", "pembayaran", "Pembayaran dihapus");
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateExpense(id: string, formData: FormData) {
  const supabase = createClient();
  const amount = Number(formData.get("amount") || 0);
  const kategori = String(formData.get("kategori") || "");
  if (!id || !amount || !kategori) return { error: "Kategori & nominal wajib diisi." };
  const { error } = await supabase.from("expenses").update({
    kategori,
    description: String(formData.get("description") || "") || "-",
    amount,
    method: String(formData.get("method") || "transfer"),
    expense_date: String(formData.get("expense_date") || new Date().toISOString().slice(0, 10)),
  }).eq("id", id);
  if (error) return { error: error.message };
  await logActivity("ubah", "pengeluaran", `Pengeluaran diubah: Rp ${amount.toLocaleString("id-ID")}`);
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteExpense(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { error: error.message };
  await logActivity("hapus", "pengeluaran", "Pengeluaran dihapus");
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function addExpense(formData: FormData) {
  const supabase = createClient();
  const amount = Number(formData.get("amount") || 0);
  const kategori = String(formData.get("kategori") || "");
  if (!amount || !kategori) return { error: "Kategori & nominal wajib diisi." };

  const bukti = String(formData.get("bukti_path") || "").trim() || null;
  const { data: ins, error } = await supabase.from("expenses").insert({
    kategori,
    description: String(formData.get("description") || "") || "-",
    amount,
    method: String(formData.get("method") || "transfer"),
    expense_date: String(formData.get("expense_date") || new Date().toISOString().slice(0, 10)),
  }).select("id").single();
  if (error) return { error: error.message };
  // Lampirkan bukti bila ada (toleran: diabaikan kalau kolom belum ada / migrasi 0017 belum jalan)
  if (bukti && ins?.id) await supabase.from("expenses").update({ bukti_path: bukti }).eq("id", ins.id);
  await logActivity("buat", "pengeluaran", `Rp ${amount.toLocaleString("id-ID")}`);
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  return { ok: true };
}
