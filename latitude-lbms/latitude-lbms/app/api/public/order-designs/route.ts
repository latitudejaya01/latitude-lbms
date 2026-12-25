import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Gambar desain untuk halaman approval publik.
// GET /api/public/order-designs?id=<order_id>  ->  { designs: [{url, filename}] }
export async function GET(req: Request) {
  const id = (new URL(req.url).searchParams.get("id") || "").trim();
  if (!id) return NextResponse.json({ designs: [] });

  const supabase = createAdminClient();
  if (!supabase) return NextResponse.json({ designs: [] });

  let rows: any[] = [];
  {
    const r = await supabase.from("order_designs").select("path, filename, note, created_at").eq("order_id", id).order("created_at", { ascending: true });
    if (r.error) {
      const r2 = await supabase.from("order_designs").select("path, filename, created_at").eq("order_id", id).order("created_at", { ascending: true });
      rows = ((r2.data ?? []) as any[]).map((d) => ({ ...d, note: null }));
    } else rows = r.data ?? [];
  }

  const list = rows as { path: string; filename: string | null; note: string | null }[];
  if (list.length === 0) return NextResponse.json({ designs: [] });

  const paths = list.map((d) => d.path).filter(Boolean);
  const { data: signed } = await supabase.storage.from("designs").createSignedUrls(paths, 3600);
  const urlByPath = new Map<string, string>();
  for (const s of (signed ?? []) as any[]) if (s?.path && s?.signedUrl) urlByPath.set(s.path, s.signedUrl);

  const designs = list
    .map((d) => ({ url: urlByPath.get(d.path) ?? null, filename: d.filename ?? "desain", note: d.note ?? null }))
    .filter((d) => d.url);

  // Sertakan juga "Desain Final" tunggal (orders.design_url, base64) bila ada
  const extra: { url: string; filename: string; note: string | null }[] = [];
  try {
    const { data: ord } = await supabase.from("orders").select("design_url, design_note").eq("id", id).maybeSingle();
    if (ord?.design_url) extra.push({ url: ord.design_url as string, filename: "Desain Final", note: (ord as any).design_note ?? null });
  } catch { /* ignore */ }

  return NextResponse.json({ designs: [...extra, ...designs] });
}
