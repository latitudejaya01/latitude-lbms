"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PIPELINE } from "@/lib/types";

export async function addOrder(formData: FormData) {
  const supabase = createClient();

  const customer_id = String(formData.get("customer_id") || "");
  const product = String(formData.get("product") || "").trim();
  const qty = Number(formData.get("qty") || 0);
  const harga = Number(formData.get("harga") || 0);
  const deadline = String(formData.get("deadline") || "") || null;
  if (!customer_id || !qty || !harga) {
    return { error: "Customer, qty, dan harga wajib diisi." };
  }
  const total = qty * harga;

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      customer_id,
      order_date: new Date().toISOString().slice(0, 10),
      deadline,
      total,
      status: "inquiry",
    })
    .select("id, work_order_no")
    .single();

  if (error || !order) return { error: error?.message ?? "Gagal membuat order." };

  await supabase.from("order_items").insert({
    order_id: order.id,
    product_name: product || "Produk",
    qty,
    unit_price: harga,
    line_total: total,
  });

  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true, work_order_no: order.work_order_no };
}

export async function advanceOrder(orderId: string, currentStatus: string) {
  const supabase = createClient();
  const idx = PIPELINE.findIndex((p) => p.key === currentStatus);
  const next = PIPELINE[Math.min(idx + 1, PIPELINE.length - 1)];
  const { error } = await supabase.from("orders").update({ status: next.key }).eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true, status: next.key };
}

export async function setOrderStatus(orderId: string, status: string) {
  const supabase = createClient();
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  return { ok: true };
}

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

export async function saveNameList(orderId: string, text: string) {
  const supabase = createClient();

  const rows = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => {
      let s = line.replace(/^\s*\d+[.)]?\s*/, "").trim();
      let nama = s;
      let size: string | null = null;
      if (s.includes(",")) {
        const parts = s.split(",");
        nama = parts[0].trim();
        const b = (parts[1] || "").trim().toUpperCase();
        if (SIZES.includes(b)) size = b;
      } else {
        const toks = s.split(/\s+/);
        const last = (toks[toks.length - 1] || "").toUpperCase();
        if (SIZES.includes(last) && toks.length > 1) {
          size = last;
          nama = toks.slice(0, -1).join(" ");
        }
      }
      return { order_id: orderId, no: i + 1, nama, size };
    })
    .filter((r) => r.nama);

  // Ganti seluruh daftar untuk order ini
  await supabase.from("order_name_list").delete().eq("order_id", orderId);
  if (rows.length) {
    const { error } = await supabase.from("order_name_list").insert(rows);
    if (error) return { error: error.message };
  }
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, count: rows.length };
}

export async function addPayment(
  orderId: string,
  data: { type: string; amount: number; method: string; paid_at: string; notes?: string }
) {
  const supabase = createClient();
  if (!data.amount || data.amount <= 0) return { error: "Nominal pembayaran harus lebih dari 0." };
  const { error } = await supabase.from("payments").insert({
    order_id: orderId,
    type: data.type || "dp",
    amount: data.amount,
    method: data.method || "transfer",
    paid_at: data.paid_at || new Date().toISOString().slice(0, 10),
    notes: data.notes || null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/finance");
  return { ok: true };
}

export async function saveDesign(
  orderId: string,
  data: { design_url: string; design_version: string; design_note: string; spec_note: string }
) {
  const supabase = createClient();
  const { error } = await supabase
    .from("orders")
    .update({
      design_url: data.design_url || null,
      design_version: data.design_version || null,
      design_note: data.design_note || null,
      spec_note: data.spec_note || null,
    })
    .eq("id", orderId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  return { ok: true };
}

export async function deleteOrder(orderId: string) {
  const supabase = createClient();
  // Pembayaran terkunci di database (on delete restrict) → hapus dulu,
  // sisanya (invoice, piutang, item, job, dsb.) terhapus otomatis (cascade).
  const { error: payErr } = await supabase.from("payments").delete().eq("order_id", orderId);
  if (payErr) return { error: "Gagal hapus pembayaran order: " + payErr.message };

  const { error } = await supabase.from("orders").delete().eq("id", orderId);
  if (error) {
    if (error.message.includes("foreign key") || (error as any).code === "23503") {
      return { error: "Order masih terkait data lain yang terkunci sehingga belum bisa dihapus." };
    }
    return { error: error.message };
  }
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true };
}
