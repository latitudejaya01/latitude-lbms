import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { tgl } from "@/lib/format";
import { SpecSheet } from "@/components/spec-sheet";

export const dynamic = "force-dynamic";

export default async function SpecViewPage({ params }: { params: { id: string } }) {
  const profile = await requireProfile();
  if (!["owner", "sales", "produksi", "marketing"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("id, work_order_no, order_date, deadline, notes, customers(nama_pic, instansi, whatsapp, lokasi)")
    .eq("id", params.id)
    .maybeSingle();
  if (!order) notFound();

  const cust: any = (order as any).customers || {};

  let designRows: any[] = [];
  {
    const r = await supabase.from("order_designs").select("path, filename, note").eq("order_id", params.id).order("created_at", { ascending: true });
    if (r.error) {
      const r2 = await supabase.from("order_designs").select("path, filename").eq("order_id", params.id).order("created_at", { ascending: true });
      designRows = ((r2.data ?? []) as any[]).map((d) => ({ ...d, note: null }));
    } else designRows = r.data ?? [];
  }
  let images: { url: string; filename: string; note?: string | null }[] = [];
  const paths = (designRows as any[]).map((d) => d.path).filter(Boolean);
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("designs").createSignedUrls(paths, 3600);
    const byPath = new Map<string, string>();
    for (const s of (signed ?? []) as any[]) if (s?.path && s?.signedUrl) byPath.set(s.path, s.signedUrl);
    images = (designRows as any[])
      .map((d) => ({ url: byPath.get(d.path) ?? "", filename: d.filename ?? "desain", note: d.note ?? null }))
      .filter((d) => d.url);
  }

  const { data: itemRows } = await supabase.from("order_items").select("product_name, qty, material_name").eq("order_id", params.id);
  const items = ((itemRows ?? []) as any[]).map((it) => ({ product: it.product_name as string, qty: Number(it.qty ?? 0), material: (it.material_name as string) || "" }));

  // Template base per jenis produk (toleran bila tabel belum ada)
  const tplRes = await supabase.from("design_templates").select("id, nama, base_path, jahit, bordir").eq("is_active", true).order("created_at", { ascending: true });
  const tplRows = (tplRes.data ?? []) as any[];
  const tplPaths = tplRows.map((r) => r.base_path).filter(Boolean) as string[];
  const tplByPath = new Map<string, string>();
  if (tplPaths.length) {
    const { data: signed } = await supabase.storage.from("designs").createSignedUrls(tplPaths, 3600);
    for (const s of (signed ?? []) as any[]) if (s?.path && s?.signedUrl) tplByPath.set(s.path, s.signedUrl);
  }
  const templates = tplRows.map((r) => ({
    id: r.id as string, nama: r.nama as string,
    baseUrl: r.base_path ? (tplByPath.get(r.base_path) ?? null) : null,
    jahit: Array.isArray(r.jahit) ? (r.jahit as string[]) : [],
    bordir: Array.isArray(r.bordir) ? (r.bordir as any[]) : [],
  }));

  return (
    <div className="min-h-screen bg-[var(--bg-2)] p-5">
      <div className="no-print mx-auto mb-3 max-w-[820px]">
        <Link href="/spec" className="text-[13px] font-semibold text-[#2bb6a3]">← Semua order</Link>
      </div>
      <SpecSheet
        orderId={params.id}
        wo={(order as any).work_order_no}
        tanggal={tgl((order as any).order_date)}
        deadline={(order as any).deadline ? tgl((order as any).deadline) : null}
        customerNama={cust.nama_pic || ""}
        customerInstansi={cust.instansi || ""}
        lokasi={cust.lokasi || ""}
        images={images}
        items={items}
        templates={templates}
      />
    </div>
  );
}
