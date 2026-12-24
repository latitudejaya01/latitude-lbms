"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addMaterial(formData: FormData) {
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  if (!nama) return { error: "Nama bahan wajib diisi." };

  const { count } = await supabase.from("materials").select("id", { count: "exact", head: true });
  const code = "MAT-" + String((count ?? 0) + 1).padStart(2, "0");

  const { data: mat, error } = await supabase
    .from("materials")
    .insert({
      material_code: code,
      nama,
      kategori: String(formData.get("kategori") || "kain"),
      unit: String(formData.get("unit") || "meter"),
      purchase_price: Number(formData.get("purchase_price") || 0),
    })
    .select("id")
    .single();
  if (error || !mat) return { error: error?.message ?? "Gagal menambah bahan." };

  await supabase.from("inventory").insert({
    material_id: mat.id,
    qty_on_hand: Number(formData.get("qty_on_hand") || 0),
    min_stock: Number(formData.get("min_stock") || 0),
    reorder_point: Number(formData.get("min_stock") || 0),
  });

  revalidatePath("/inventory");
  return { ok: true };
}

export async function deleteStockMovement(id: string) {
  const supabase = createClient();
  if (!id) return { error: "Data tidak valid." };
  const { data: mv } = await supabase.from("stock_movements").select("material_id, type, qty").eq("id", id).single();
  if (!mv) return { error: "Pergerakan stok tidak ditemukan." };

  const { error: delErr } = await supabase.from("stock_movements").delete().eq("id", id);
  if (delErr) return { error: delErr.message };

  // Balikkan efek ke saldo stok (masuk/adjustment semula +qty, keluar semula -qty)
  const { data: inv } = await supabase.from("inventory").select("id, qty_on_hand").eq("material_id", (mv as any).material_id).single();
  if (inv) {
    const originalDelta = (mv as any).type === "keluar" ? -Number((mv as any).qty) : Number((mv as any).qty);
    const newQty = Number(inv.qty_on_hand) - originalDelta;
    await supabase.from("inventory").update({ qty_on_hand: newQty }).eq("id", inv.id);
  }

  revalidatePath("/inventory");
  revalidatePath("/stok");
  return { ok: true };
}

export async function addStockMovement(formData: FormData) {
  const supabase = createClient();
  const material_id = String(formData.get("material_id") || "");
  const type = String(formData.get("type") || "masuk");
  const qty = Number(formData.get("qty") || 0);
  if (!material_id || !qty) return { error: "Bahan & jumlah wajib diisi." };

  const { error: moveErr } = await supabase.from("stock_movements").insert({
    material_id,
    type,
    qty,
    notes: String(formData.get("notes") || "") || null,
  });
  if (moveErr) return { error: moveErr.message };

  // Perbarui stok on-hand
  const { data: inv } = await supabase
    .from("inventory")
    .select("id, qty_on_hand")
    .eq("material_id", material_id)
    .single();
  if (inv) {
    const delta = type === "keluar" ? -qty : type === "masuk" ? qty : qty;
    const newQty = Number(inv.qty_on_hand) + delta;
    await supabase.from("inventory").update({ qty_on_hand: newQty }).eq("id", inv.id);
  }

  revalidatePath("/inventory");
  return { ok: true };
}
