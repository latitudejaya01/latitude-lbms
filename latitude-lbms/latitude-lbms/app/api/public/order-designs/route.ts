import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { matchJenis } from "@/lib/jenis";

export const dynamic = "force-dynamic";

const isImg = (n: string | null) => !!n && /\.(png|jpe?g|webp|gif|bmp|svg|heic)$/i.test(n);

// Semua foto desain untuk approval di link WO/approval:
// Desain Final (base64) + Foto Desain & Mockup (order_designs) + Logo/Artwork (order_logos).
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = (sp.get("id") || "").trim();
  if (!id) return NextResponse.json({ designs: [] });

  const sb = createAdminClient();
  if (id === "__diag__") {
    if (!sb) return NextResponse.json({ hasServiceRole: false, note: "SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel" });
    // Diagnostik aman (hanya angka/boolean, tanpa isi order): ?id=__diag__&wo=WO-2026-0009
    const woNo = (sp.get("wo") || "").trim();
    if (woNo) {
      const dbg: any = { hasServiceRole: true };
      const { data: o, error: oErr } = await sb.from("orders").select("id, design_url, size_chart_path").eq("work_order_no", woNo).maybeSingle();
      dbg.orderFound = !!o; dbg.orderErr = oErr?.message ?? null;
      if (o) {
        const oid = (o as any).id;
        dbg.hasDesignUrl = !!(o as any).design_url;
        dbg.sizeChartOnOrder = !!(o as any).size_chart_path;
        const { data: ds, error: dErr } = await sb.from("order_designs").select("path, filename").eq("order_id", oid);
        dbg.orderDesignsErr = dErr?.message ?? null;
        const dr = (ds ?? []) as any[];
        dbg.designRows = dr.length;
        dbg.designWithPath = dr.filter((d) => !!d.path).length;
        dbg.designImgRows = dr.filter((d) => d.path && isImg(d.filename)).length;
        const { data: lg, error: lErr } = await sb.from("order_logos").select("path").eq("order_id", oid);
        dbg.logosErr = lErr?.message ?? null;
        dbg.logoWithPath = ((lg ?? []) as any[]).filter((l) => !!l.path).length;
        const { data: it } = await sb.from("order_items").select("product_name").eq("order_id", oid).limit(1).maybeSingle();
        dbg.jenisMatched = !!matchJenis((it as any)?.product_name);
        if (dbg.jenisMatched) { const { data: lc } = await sb.from("size_charts").select("path").eq("jenis", matchJenis((it as any)?.product_name)!).maybeSingle(); dbg.sizeChartLib = !!(lc as any)?.path; }
        const sample = dr.find((d) => d.path)?.path || (o as any).size_chart_path || null;
        if (sample) { const { data: sg, error: sErr } = await sb.storage.from("designs").createSignedUrls([sample], 60); dbg.signTestOk = !!sg?.[0]?.signedUrl; dbg.signErr = sErr?.message ?? null; }
      }
      return NextResponse.json(dbg);
    }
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

  // Biaya tambahan / add-on (bila tabel 0031 ada)
  let addons: { product_ref: string | null; label: string; qty: number; unit_price: number; line_total: number }[] = [];
  try {
    const { data: ad } = await supabase.from("order_addons").select("product_ref, label, qty, unit_price, line_total, created_at").eq("order_id", id).order("created_at", { ascending: true });
    addons = ((ad ?? []) as any[]).map((x) => ({ product_ref: x.product_ref ?? null, label: x.label, qty: Number(x.qty) || 0, unit_price: Number(x.unit_price) || 0, line_total: Number(x.line_total) || (Number(x.qty) || 0) * (Number(x.unit_price) || 0) }));
  } catch { /* ignore */ }

  return NextResponse.json({ designs: out, sizeChart, rekap, addons });
}
