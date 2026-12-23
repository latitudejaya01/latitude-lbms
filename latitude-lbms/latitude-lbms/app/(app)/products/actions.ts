"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { clearMemo } from "@/lib/cache";

export async function addProduct(formData: FormData) {
  const me = await requireProfile();
  if (me.role !== "owner") return { error: "Hanya Owner yang dapat menambah produk." };
  const nama = String(formData.get("nama") || "").trim();
  const kategori = String(formData.get("kategori") || "").trim() || null;
  const base_price = Number(formData.get("base_price") || 0);
  const sku = String(formData.get("sku") || "").trim() || null;
  if (!nama) return { error: "Nama produk wajib diisi." };

  const supabase = createClient();
  const { error } = await supabase.from("products").insert({ nama, kategori, base_price, sku });
  if (error) return { error: error.message };
  clearMemo("active-products");
  revalidatePath("/products");
  return { ok: true };
}

export async function deleteProduct(id: string) {
  const me = await requireProfile();
  if (me.role !== "owner") return { error: "Hanya Owner." };
  const supabase = createClient();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { error: error.message };
  clearMemo("active-products");
  revalidatePath("/products");
  return { ok: true };
}
