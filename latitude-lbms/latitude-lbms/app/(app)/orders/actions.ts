"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { PIPELINE } from "@/lib/types";
import { normalizeSize, isKnownSize, sortRowsBySize } from "@/lib/sizes";

type OrderItemInput = { product: string; qty: number; harga: number; bonus?: number };

export async function addOrder(formData: FormData) {
  const supabase = createClient();

  const customer_id = String(formData.get("customer_id") || "");
  const deadline = String(formData.get("deadline") || "") || null;

  // Item bisa banyak (dikirim sebagai JSON di field "items"), atau fallback 1 item
  let items: OrderItemInput[] = [];
  const itemsRaw = String(formData.get("items") || "");
  if (itemsRaw) {
    try {
      const parsed = JSON.parse(itemsRaw);
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      /* abaikan, pakai fallback */
    }
  }
  if (items.length === 0) {
    items = [{
      product: String(formData.get("product") || "").trim(),
      qty: Number(formData.get("qty") || 0),
      harga: Number(formData.get("harga") || 0),
    }];
  }

  // Bersihkan & validasi
  const clean = items
    .map((it) => ({ product: String(it.product || "").trim() || "Produk", qty: Math.round(Number(it.qty) || 0), harga: Math.round(Number(it.harga) || 0) }))
    .filter((it) => it.qty > 0 && it.harga >= 0);
  if (!customer_id || clean.length === 0) {
    return { error: "Customer dan minimal 1 item (qty & harga) wajib diisi." };
  }

  const total = clean.reduce((a, it) => a + it.qty * it.harga, 0);

  const { data: { user } } = await supabase.auth.getUser();

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      customer_id,
      order_date: new Date().toISOString().slice(0, 10),
      deadline,
      total,
      status: "inquiry",
      created_by: user?.id ?? null,
    })
    .select("id, work_order_no")
    .single();

  if (error || !order) return { error: error?.message ?? "Gagal membuat order." };

  const rows = clean.map((it) => ({
    order_id: order.id,
    product_name: it.product,
    qty: it.qty,
    unit_price: it.harga,
    line_total: it.qty * it.harga,
  }));
  await supabase.from("order_items").insert(rows);
  // Warisi marketing dari customer (toleran bila kolom belum ada)
  try {
    const { data: cm } = await supabase.from("customers").select("marketing").eq("id", customer_id).maybeSingle();
    const mk = String((cm as any)?.marketing ?? "").trim();
    if (mk) await supabase.from("orders").update({ admin_marketing: mk }).eq("id", order.id);
  } catch { /* ignore */ }
  await logActivity("buat", "order", `${order.work_order_no} — ${clean.length} item, total ${total.toLocaleString("id-ID")}`);

  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true, work_order_no: order.work_order_no };
}

export async function duplicateOrder(orderId: string) {
  const supabase = createClient();
  const { data: src } = await supabase.from("orders").select("customer_id, deadline").eq("id", orderId).maybeSingle();
  if (!src) return { error: "Order sumber tidak ditemukan." };

  const { data: items } = await supabase
    .from("order_items")
    .select("id, product_id, product_name, material_id, material_name, qty, unit_price, line_total")
    .eq("order_id", orderId);
  const srcItems = (items ?? []) as any[];
  const total = srcItems.reduce((a, it) => a + (Number(it.line_total) || Number(it.qty) * Number(it.unit_price) || 0), 0);

  const { data: { user } } = await supabase.auth.getUser();
  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      customer_id: (src as any).customer_id,
      order_date: new Date().toISOString().slice(0, 10),
      deadline: (src as any).deadline ?? null,
      total,
      status: "inquiry",
      created_by: user?.id ?? null,
    })
    .select("id, work_order_no")
    .single();
  if (error || !order) return { error: error?.message ?? "Gagal menduplikat order." };

  for (const it of srcItems) {
    const { data: ni } = await supabase
      .from("order_items")
      .insert({
        order_id: order.id,
        product_id: it.product_id ?? null,
        product_name: it.product_name,
        material_id: it.material_id ?? null,
        material_name: it.material_name ?? null,
        qty: it.qty,
        unit_price: it.unit_price,
        line_total: Number(it.line_total) || Number(it.qty) * Number(it.unit_price) || 0,
      })
      .select("id")
      .single();
    if (ni?.id) {
      const { data: sizes } = await supabase.from("size_details").select("size_label, qty").eq("order_item_id", it.id);
      const rows = ((sizes ?? []) as any[]).map((s) => ({ order_item_id: ni.id, size_label: s.size_label, qty: s.qty }));
      if (rows.length) await supabase.from("size_details").insert(rows);
    }
  }

  await logActivity("buat", "order", `${order.work_order_no} — duplikat dari order lain`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true, id: order.id, work_order_no: order.work_order_no };
}

// Catat biaya produksi untuk sebuah order (masuk ke pengeluaran dgn order_id,
// dipakai menghitung HPP & laba per order, dan muncul di Keuangan).
const COST_CAT: Record<string, string> = {
  "Bahan Baku": "bahan_baku",
  "Jahit": "vendor_produksi",
  "Sablon / Bordir": "vendor_produksi",
  "Vendor Produksi": "vendor_produksi",
  "Packaging": "bahan_baku",
  "Lainnya": "lainnya",
};
// Ubah daftar item + total order yang sudah ada (mis. ada penambahan item/qty).
// Hapus item lama, tulis ulang, lalu update total order + piutang terkait.
export async function saveOrderItems(orderId: string, items: OrderItemInput[]) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak valid." };

  const clean = (items ?? [])
    .map((it) => ({ product: String(it.product || "").trim() || "Produk", qty: Math.round(Number(it.qty) || 0), harga: Math.round(Number(it.harga) || 0), bonus: Math.max(0, Math.round(Number(it.bonus) || 0)) }))
    .filter((it) => it.qty > 0 && it.harga >= 0);
  if (clean.length === 0) return { error: "Minimal 1 item (qty & harga) wajib diisi." };

  // Harga hanya dihitung dari qty berbayar (bonus gratis tidak menambah harga)
  const total = clean.reduce((a, it) => a + it.qty * it.harga, 0);

  // Ganti seluruh item
  const { error: delErr } = await supabase.from("order_items").delete().eq("order_id", orderId);
  if (delErr) return { error: delErr.message };
  const rows = clean.map((it) => ({
    order_id: orderId,
    product_name: it.product,
    qty: it.qty,
    unit_price: it.harga,
    line_total: it.qty * it.harga,
    bonus_qty: it.bonus,
  }));
  let insErr = (await supabase.from("order_items").insert(rows)).error;
  if (insErr && /bonus_qty/.test(insErr.message || "")) {
    // Kolom bonus_qty belum ada (SQL 0027 belum dijalankan) — simpan tanpa bonus
    insErr = (await supabase.from("order_items").insert(rows.map(({ bonus_qty, ...r }) => r))).error;
  }
  if (insErr) return { error: insErr.message };

  // Total = subtotal item + biaya tambahan (add-on). Diskon/PPN tetap terpisah di invoice.
  const finalTotal = await recomputeOrderTotal(supabase, orderId);

  await logActivity("ubah", "order", `Ubah item & total order → ${clean.length} item, total ${finalTotal.toLocaleString("id-ID")}`);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true, total: finalTotal };
}

// Ubah header Work Order: deadline, metode kirim, alamat kirim, admin/marketing.
export async function updateOrderHeader(orderId: string, formData: FormData) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak valid." };
  const deadline = String(formData.get("deadline") || "") || null;
  const metode_kirim = String(formData.get("metode_kirim") || "").trim() || null;
  const alamat_kirim = String(formData.get("alamat_kirim") || "").trim() || null;
  const admin_marketing = String(formData.get("admin_marketing") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  const { error } = await supabase
    .from("orders")
    .update({ deadline, metode_kirim, alamat_kirim, admin_marketing, notes })
    .eq("id", orderId);
  if (error) return { error: error.message };
  // Resi & kurir (toleran: kolom baru 0019 — best-effort, tak bikin error kalau belum ada)
  const resi = String(formData.get("resi") || "").trim() || null;
  const kurir = String(formData.get("kurir") || "").trim() || null;
  if (formData.has("resi") || formData.has("kurir")) {
    await supabase.from("orders").update({ resi, kurir }).eq("id", orderId);
  }
  await logActivity("ubah", "order", "Ubah header WO (deadline/kirim/admin)");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function addOrderCost(orderId: string, formData: FormData) {
  const supabase = createClient();
  const komponen = String(formData.get("komponen") || "Lainnya");
  const ket = String(formData.get("keterangan") || "").trim();
  const amount = Number(formData.get("amount") || 0);
  if (!orderId || !amount || amount <= 0) return { error: "Nominal biaya wajib diisi." };
  const kategori = COST_CAT[komponen] ?? "lainnya";
  const description = ket ? `${komponen} — ${ket}` : komponen;
  const { error } = await supabase.from("expenses").insert({
    kategori,
    description,
    amount,
    method: "tunai",
    expense_date: new Date().toISOString().slice(0, 10),
    order_id: orderId,
  });
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteOrderCost(expenseId: string, orderId: string) {
  const supabase = createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
  if (error) return { error: error.message };
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/finance");
  return { ok: true };
}

export async function updateInvoiceTerms(orderId: string, formData: FormData) {
  const supabase = createClient();
  const discount = Math.max(0, Number(formData.get("discount") || 0));
  const tax_percent = Math.max(0, Number(formData.get("tax_percent") || 0));
  const due_date = String(formData.get("due_date") || "") || null;
  const { error } = await supabase.from("orders").update({ discount, tax_percent, due_date }).eq("id", orderId);
  if (error) return { error: error.message };
  await logActivity("ubah", "order", "Ubah diskon/PPN/jatuh tempo invoice");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  return { ok: true };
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


export async function saveNameList(orderId: string, text: string) {
  const supabase = createClient();

  const parsed = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      let s = line.replace(/^\s*\d+[.)]?\s*/, "").trim();
      let nama = s;
      let size: string | null = null;
      if (s.includes(",")) {
        const parts = s.split(",");
        nama = parts[0].trim();
        const b = (parts[1] || "").trim();
        if (isKnownSize(b)) size = normalizeSize(b);
      } else {
        const toks = s.split(/\s+/);
        const last = toks[toks.length - 1] || "";
        if (isKnownSize(last) && toks.length > 1) {
          size = normalizeSize(last);
          nama = toks.slice(0, -1).join(" ");
        }
      }
      return { order_id: orderId, nama, size };
    })
    .filter((r) => r.nama);

  // RAPIKAN: urutkan ukuran terkecil → terbesar, lalu nomor urut ulang 1..N.
  const rows = sortRowsBySize(parsed).map((r, i) => ({ ...r, no: i + 1 }));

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

export async function updatePayment(
  id: string,
  orderId: string,
  data: { type: string; amount: number; method: string; paid_at: string; notes?: string }
) {
  const supabase = createClient();
  if (!id) return { error: "Data pembayaran tidak valid." };
  if (!data.amount || data.amount <= 0) return { error: "Nominal pembayaran harus lebih dari 0." };
  const { error } = await supabase
    .from("payments")
    .update({
      type: data.type || "dp",
      amount: data.amount,
      method: data.method || "transfer",
      paid_at: data.paid_at || new Date().toISOString().slice(0, 10),
      notes: data.notes ?? null,
    })
    .eq("id", id);
  if (error) return { error: error.message };
  await logActivity("ubah", "pembayaran", `Pembayaran diubah: ${(data.type || "dp").toUpperCase()} Rp ${data.amount.toLocaleString("id-ID")}`);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/finance");
  return { ok: true };
}

export async function deletePayment(id: string, orderId: string) {
  const supabase = createClient();
  if (!id) return { error: "Data pembayaran tidak valid." };
  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) return { error: error.message };
  await logActivity("hapus", "pembayaran", "Pembayaran dihapus");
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
  const { data: ord } = await supabase.from("orders").select("work_order_no").eq("id", orderId).single();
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
  await logActivity("hapus", "order", `${ord?.work_order_no ?? "Order"} dihapus (beserta pembayaran & invoice)`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true };
}

// Edit cepat Marketing langsung di order (tak bergantung isian customer). Langsung update laporan.
export async function setOrderMarketing(orderId: string, value: string) {
  const supabase = createClient();
  const v = String(value || "").trim() || null;
  const { error } = await supabase.from("orders").update({ admin_marketing: v }).eq("id", orderId);
  if (error) return { error: error.message };
  await logActivity("ubah", "marketing order", v ? `Marketing: ${v}` : "Marketing dikosongkan");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/sales-performance");
  return { ok: true };
}

// Hitung ulang total order = subtotal item + biaya tambahan (add-on). Toleran bila tabel add-on belum ada.
async function recomputeOrderTotal(supabase: any, orderId: string) {
  const [{ data: its }, adsRes] = await Promise.all([
    supabase.from("order_items").select("line_total").eq("order_id", orderId),
    supabase.from("order_addons").select("line_total").eq("order_id", orderId),
  ]);
  const itemsSum = ((its ?? []) as any[]).reduce((a, r) => a + Number(r.line_total ?? 0), 0);
  const addSum = ((adsRes?.data ?? []) as any[]).reduce((a, r) => a + Number(r.line_total ?? 0), 0);
  const total = itemsSum + addSum;
  await supabase.from("orders").update({ subtotal: total, total }).eq("id", orderId);
  await supabase.from("receivables").update({ amount_due: total }).eq("order_id", orderId).in("status", ["open", "partial", "overdue"]);
  return total;
}

export type OrderAddonInput = { product_ref?: string; label: string; qty: number; harga: number };
export async function saveOrderAddons(orderId: string, addons: OrderAddonInput[]) {
  const supabase = createClient();
  if (!orderId) return { error: "Order tidak valid." };
  const clean = (addons ?? [])
    .map((a) => ({ product_ref: String(a.product_ref || "").trim() || null, label: String(a.label || "").trim(), qty: Math.max(1, Math.round(Number(a.qty) || 1)), harga: Math.max(0, Math.round(Number(a.harga) || 0)) }))
    .filter((a) => a.label);
  const { error: delErr } = await supabase.from("order_addons").delete().eq("order_id", orderId);
  if (delErr) return { error: /order_addons|relation|does not exist|schema cache/i.test(delErr.message || "") ? "Fitur biaya tambahan belum aktif — jalankan SQL 0031 dulu." : delErr.message };
  if (clean.length) {
    const { error: insErr } = await supabase.from("order_addons").insert(clean.map((a) => ({ order_id: orderId, product_ref: a.product_ref, label: a.label, qty: a.qty, unit_price: a.harga })));
    if (insErr) return { error: insErr.message };
  }
  const total = await recomputeOrderTotal(supabase, orderId);
  await logActivity("ubah", "order", `Ubah biaya tambahan → ${clean.length} baris`);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  return { ok: true, total };
}
