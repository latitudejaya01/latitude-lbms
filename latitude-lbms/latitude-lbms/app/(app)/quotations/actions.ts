"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

type Item = { produk: string; qty: number; harga: number };

export async function addQuotation(p: { nama: string; instansi: string; whatsapp: string; catatan: string; valid_until: string; items: Item[] }) {
  await requireProfile();
  const supabase = createClient();
  if (!p.nama?.trim()) return { error: "Nama customer wajib diisi." };
  const items = (p.items || [])
    .map((it) => ({ produk: String(it.produk || "").trim() || "Produk", qty: Math.round(Number(it.qty) || 0), harga: Math.round(Number(it.harga) || 0) }))
    .filter((it) => it.qty > 0);
  if (!items.length) return { error: "Minimal 1 item penawaran." };
  const total = items.reduce((a, it) => a + it.qty * it.harga, 0);

  const { count } = await supabase.from("quotations").select("id", { count: "exact", head: true });
  const no = "PNW-" + String((count ?? 0) + 1).padStart(3, "0");

  const { error } = await supabase.from("quotations").insert({
    no, nama: p.nama.trim(), instansi: p.instansi?.trim() || null, whatsapp: p.whatsapp?.trim() || null,
    items, catatan: p.catatan?.trim() || null, total, valid_until: p.valid_until || null, status: "draft",
  });
  if (error) return { error: error.message };
  revalidatePath("/quotations");
  return { ok: true };
}

export async function deleteQuotation(id: string) {
  await requireProfile();
  const supabase = createClient();
  const { error } = await supabase.from("quotations").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/quotations");
  return { ok: true };
}

export async function setQuotationStatus(id: string, status: string) {
  await requireProfile();
  const supabase = createClient();
  await supabase.from("quotations").update({ status }).eq("id", id);
  revalidatePath("/quotations");
  return { ok: true };
}

// Jadikan order: buat/temukan customer + order + item dari penawaran.
export async function convertQuotationToOrder(id: string) {
  await requireProfile();
  const supabase = createClient();
  const { data: q } = await supabase.from("quotations").select("*").eq("id", id).maybeSingle();
  if (!q) return { error: "Penawaran tidak ditemukan." };
  if (q.order_id) return { error: "Penawaran ini sudah jadi order." };

  // customer by whatsapp
  const wa = (q.whatsapp || "").replace(/[^0-9]/g, "");
  let custId: string | null = null;
  if (wa) {
    const { data: c } = await supabase.from("customers").select("id").ilike("whatsapp", `%${wa.slice(-8)}%`).limit(1).maybeSingle();
    custId = (c as any)?.id ?? null;
  }
  if (!custId) {
    const { count } = await supabase.from("customers").select("id", { count: "exact", head: true });
    const code = "CUST-" + String((count ?? 0) + 1).padStart(3, "0");
    const { data: nc } = await supabase.from("customers").insert({
      customer_code: code, nama_pic: q.nama, instansi: q.instansi, whatsapp: q.whatsapp,
      source: "Penawaran", potensi_value: q.total, status: "deal", notes: `Dari penawaran ${q.no}`,
    }).select("id").single();
    custId = (nc as any)?.id ?? null;
  }
  if (!custId) return { error: "Gagal membuat customer." };

  const items = (q.items || []) as Item[];
  const total = Number(q.total ?? 0);
  const { data: ord, error: oErr } = await supabase.from("orders").insert({
    customer_id: custId, status: "inquiry", order_date: new Date().toISOString().slice(0, 10),
    subtotal: total, discount: 0, total, notes: `Dari penawaran ${q.no}${q.catatan ? "\n" + q.catatan : ""}`,
  }).select("id").single();
  if (oErr) return { error: oErr.message };
  const oid = (ord as any).id;

  if (items.length) {
    await supabase.from("order_items").insert(items.map((it) => ({ order_id: oid, product_name: it.produk, qty: it.qty, unit_price: it.harga, line_total: it.qty * it.harga })));
  }
  await supabase.from("quotations").update({ status: "disetujui", order_id: oid }).eq("id", id);
  revalidatePath("/quotations");
  revalidatePath("/orders");
  return { ok: true, orderId: oid };
}
