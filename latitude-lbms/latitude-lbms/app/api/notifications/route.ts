import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const DELIVERED = "(pelunasan_pengiriman,aftersales)";

export async function GET() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ items: [] }, { status: 401 });

  const today = new Date().toISOString().slice(0, 10);
  const d2 = new Date(); d2.setDate(d2.getDate() + 2);
  const in2 = d2.toISOString().slice(0, 10);

  const items: any[] = [];

  try {
    const [{ data: late }, { data: soon }, { data: komplain }] = await Promise.all([
      supabase.from("orders").select("id, work_order_no, deadline").lt("deadline", today).not("status", "in", DELIVERED).order("deadline", { ascending: true }).limit(8),
      supabase.from("orders").select("id, work_order_no, deadline").gte("deadline", today).lte("deadline", in2).not("status", "in", DELIVERED).order("deadline", { ascending: true }).limit(8),
      supabase.from("order_notes").select("id, order_id, body").eq("kind", "komplain").neq("status", "selesai").order("created_at", { ascending: false }).limit(8),
    ]);

    for (const o of (late ?? []) as any[]) items.push({ icon: "⏰", tone: "r", title: `${o.work_order_no} — telat`, sub: `Deadline ${o.deadline}`, href: `/orders/${o.id}` });
    for (const k of (komplain ?? []) as any[]) items.push({ icon: "⚠️", tone: "r", title: "Komplain customer", sub: (k.body || "Perlu ditindaklanjuti").slice(0, 46), href: `/orders/${k.order_id}` });
    for (const o of (soon ?? []) as any[]) items.push({ icon: "📅", tone: "y", title: `${o.work_order_no} — segera deadline`, sub: `Deadline ${o.deadline}`, href: `/orders/${o.id}` });
  } catch { /* tolerate missing columns */ }

  // Stok menipis (toleran)
  try {
    const [{ data: mats }, { data: inv }] = await Promise.all([
      supabase.from("materials").select("id, nama"),
      supabase.from("inventory").select("material_id, qty_on_hand, min_stock"),
    ]);
    if (mats && inv) {
      const im = new Map<string, { q: number; m: number }>();
      for (const i of inv as any[]) im.set(i.material_id, { q: Number(i.qty_on_hand ?? 0), m: Number(i.min_stock ?? 0) });
      for (const m of mats as any[]) { const s = im.get(m.id); if (s && s.q <= s.m) { items.push({ icon: "📦", tone: "y", title: `Stok menipis: ${m.nama}`, sub: `Sisa ${s.q}`, href: "/stok" }); if (items.filter((x) => x.icon === "📦").length >= 5) break; } }
    }
  } catch { /* ignore */ }

  return Response.json({ items });
}
