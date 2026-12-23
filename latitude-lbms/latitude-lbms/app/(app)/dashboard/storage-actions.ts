"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

const DELIVERED = ["pelunasan_pengiriman", "aftersales"];

// Kumpulkan path file (mentahan, logo, size chart override) dari order yang SUDAH SELESAI.
async function gather(supabase: ReturnType<typeof createClient>) {
  const { data: ords } = await supabase.from("orders").select("id, size_chart_path").in("status", DELIVERED);
  const orders = (ords ?? []) as { id: string; size_chart_path: string | null }[];
  const ids = orders.map((o) => o.id);
  if (!ids.length) return { paths: [] as string[], orderIds: [] as string[] };
  const [{ data: designs }, { data: logos }] = await Promise.all([
    supabase.from("order_designs").select("path").in("order_id", ids),
    supabase.from("order_logos").select("path").in("order_id", ids),
  ]);
  const paths = [
    ...(designs ?? []).map((d: any) => d.path),
    ...(logos ?? []).map((l: any) => l.path),
    ...orders.map((o) => o.size_chart_path),
  ].filter((p): p is string => !!p);
  return { paths, orderIds: ids };
}

// Pratinjau: berapa order selesai & berapa file yang bisa dibersihkan.
export async function storageCleanupPreview() {
  const me = await requireProfile();
  if (me.role !== "owner") return { error: "Hanya Owner." };
  const supabase = createClient();
  const { paths, orderIds } = await gather(supabase);
  return { ok: true, files: paths.length, orders: orderIds.length };
}

// Jalankan: hapus file mentahan/logo/size-chart order selesai dari Storage + baris-nya.
// Catatan: foto after-sales (dokumentasi) TIDAK ikut dihapus. Data order tetap utuh.
export async function storageCleanupRun() {
  const me = await requireProfile();
  if (me.role !== "owner") return { error: "Hanya Owner." };
  const supabase = createClient();
  const { paths, orderIds } = await gather(supabase);
  if (!orderIds.length) return { ok: true, files: 0, orders: 0 };

  // Hapus file fisik dari bucket 'designs' (batch 100 agar aman)
  for (let i = 0; i < paths.length; i += 100) {
    const chunk = paths.slice(i, i + 100);
    if (chunk.length) await supabase.storage.from("designs").remove(chunk);
  }
  // Hapus baris pencatatan file (data order inti tetap)
  await supabase.from("order_designs").delete().in("order_id", orderIds);
  await supabase.from("order_logos").delete().in("order_id", orderIds);
  await supabase.from("orders").update({ size_chart_path: null, size_chart_note: null }).in("id", orderIds);

  revalidatePath("/dashboard");
  return { ok: true, files: paths.length, orders: orderIds.length };
}
