import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { matchJenis } from "@/lib/jenis";

export const dynamic = "force-dynamic";

const isImg = (n: string | null) => !!n && /\.(png|jpe?g|webp|gif|bmp|svg|heic)$/i.test(n);

// Semua foto desain untuk approval di link WO/approval:
// Desain Final (base64) + Foto Desain & Mockup (order_designs) + Logo/Artwork (order_logos).
export async function GET(req: Request) {
  const id = (new URL(req.url).searchParams.get("id") || "").trim();
  if (!id) return NextResponse.json({ designs: [] });

  const sb = createAdminClient();
  if (id === "__diag__") {
    if (!sb) return NextResponse.json({ hasServiceRole: false, note: "SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel" });
    return NextResponse.json({ hasServiceRole: true, note: "admin client aktif" });
  }
  if (!sb) return NextResponse.json({ designs: [], sizeChart: null, rekap: [] });
  const supabase = sb; // non-null untuk dipakai di closure

  const out: { url: string; filename: string; note: string | null }[] = [];

  async function addSigned(rows: { path: string; filename: string; note: string | null }[]) {
    const paths = rows.map((r) => r.path).filter(Boolean);
    if (!paths.length) return;
    const { data: signed } = await supabase.storage.from("designs").createSignedUrls(paths, 3600);
    const m = new Map<string, string>();
    for (const s of (signed ?? []) as any[]) if (s?.path && s?.signedUrl) m.set(s.path, s.signedUrl);
    for (const r of rows) { const u = m.get(r.path); if (u) out.push({ url: u, filename: r.filename, note: r.note }); }
  }

  // 1. Desain Final tunggal (orders.design_url, base64)
  try {
    const { data: ord } = await supabase.from("orders").select("design_url, design_note").eq("id", id).maybeSingle();
    if (ord?.design_url) out.push({ url: ord.design_url as string, filename: "Desain Final", note: (ord as any).design_note ?? null });
  } catch { /* ignore */ }

  // 2. Foto Desain & Mockup (order_designs) — hanya file gambar
  try {
    let rows: any[] = [];
    const r = await supabase.from("order_designs").select("path, filename, note").eq("order_id", id).order("created_at", { ascending: true });
    if (r.error) {
      const r2 = await supabase.from("order_designs").select("path, filename").eq("order_id", id).order("created_at", { ascending: true });
      rows = ((r2.data ?? []) as any[]).map((d) => ({ ...d, note: null }));
    } else rows = r.data ?? [];
    await addSigned(rows.filter((d) => d.path && isImg(d.filename)).map((d) => ({ path: d.path, filename: d.filename ?? "desain", note: d.note ?? null })));
  } catch { /* ignore */ }

  // 3. Logo / Artwork + penempatan (order_logos)
  try {
    const { data: lr } = await supabase.from("order_logos").select("slot, path, keterangan").eq("order_id", id);
    await addSigned(((lr ?? []) as any[]).filter((l) => l.path).map((l) => ({ path: l.path, filename: `Logo/Artwork ${l.slot}`, note: l.keterangan ?? null })));
  } catch { /* ignore */ }

  // Size chart (override order → pustaka sesuai jenis produk)
  let sizeChart: { url: string; note: string | null } | null = null;
  try {
    const { data: o2 } = await supabase.from("orders").select("size_chart_path, size_chart_note").eq("id", id).maybeSingle();
    let scPath: string | null = (o2 as any)?.size_chart_path ?? null;
    let scNote: string | null = (o2 as any)?.size_chart_note ?? null;
    if (!scPath) {
      const { data: it } = await supabase.from("order_items").select("product_name").eq("order_id", id).limit(1).maybeSingle();
      const jenis = matchJenis((it as any)?.product_name);
      if (jenis) { const { data: lc } = await supabase.from("size_charts").select("path, keterangan").eq("jenis", jenis).maybeSingle(); if (lc) { scPath = (lc as any).path ?? null; scNote = scNote || ((lc as any).keterangan ?? null); } }
    }
    if (scPath) { const { data: s } = await supabase.storage.from("designs").createSignedUrls([scPath], 3600); const u = s?.[0]?.signedUrl; if (u) sizeChart = { url: u, note: scNote ?? null }; }
  } catch { /* ignore */ }

  // Rekap jumlah per size (manual, bila ada)
  let rekap: { size_label: string; qty: number }[] = [];
  try { const { data: rr } = await supabase.from("order_size_recap").select("size_label, qty").eq("order_id", id); rekap = ((rr ?? []) as any[]).map((x) => ({ size_label: x.size_label, qty: Number(x.qty) })); } catch { /* ignore */ }

  return NextResponse.json({ designs: out, sizeChart, rekap });
}
