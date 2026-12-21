import { createClient } from "@/lib/supabase/server";
import { DELIVERED } from "./types";

export type Insights = {
  topProducts: { name: string; qty: number; revenue: number }[];
  trend: { month: string; total: number }[];
  deadlineAlerts: { wo: string; customer: string; deadline: string; daysLeft: number }[];
  lowStock: { nama: string; qty: number; min: number }[];
  conversion: number;
  recommendations: string[];
  totals: { omzet: number; orders: number; customers: number; leads: number };
};

const MLABEL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export async function getInsights(): Promise<Insights> {
  const supabase = createClient();
  const [{ data: orders }, { data: items }, { data: customers }, { data: materials }, { data: inventory }] =
    await Promise.all([
      supabase.from("orders").select("id, work_order_no, status, order_date, deadline, total, customers(instansi, nama_pic)"),
      supabase.from("order_items").select("product_name, qty, line_total"),
      supabase.from("customers").select("status"),
      supabase.from("materials").select("id, nama"),
      supabase.from("inventory").select("material_id, qty_on_hand, min_stock"),
    ]);

  const ords = (orders ?? []) as any[];
  const its = (items ?? []) as any[];
  const custs = (customers ?? []) as any[];

  // Top products
  const pmap = new Map<string, { qty: number; revenue: number }>();
  for (const it of its) {
    const k = it.product_name || "Lainnya";
    const cur = pmap.get(k) ?? { qty: 0, revenue: 0 };
    cur.qty += Number(it.qty ?? 0);
    cur.revenue += Number(it.line_total ?? 0);
    pmap.set(k, cur);
  }
  const topProducts = [...pmap.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.qty - a.qty).slice(0, 6);

  // Monthly trend (last 6 months)
  const now = new Date();
  const trend: { month: string; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const total = ords.filter((o) => (o.order_date || "").slice(0, 7) === key).reduce((a, o) => a + Number(o.total ?? 0), 0);
    trend.push({ month: MLABEL[d.getMonth()], total });
  }

  // Deadline alerts (belum terkirim, deadline <=7 hari / lewat)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadlineAlerts = ords
    .filter((o) => !DELIVERED.includes(o.status) && o.deadline)
    .map((o) => {
      const dl = new Date(o.deadline);
      const daysLeft = Math.ceil((dl.getTime() - today.getTime()) / 86400000);
      return { wo: o.work_order_no, customer: o.customers?.instansi ?? o.customers?.nama_pic ?? "-", deadline: o.deadline, daysLeft };
    })
    .filter((a) => a.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  // Low stock
  const invMap = new Map<string, { qty: number; min: number }>();
  for (const i of inventory ?? []) invMap.set((i as any).material_id, { qty: Number((i as any).qty_on_hand), min: Number((i as any).min_stock) });
  const lowStock = (materials ?? [])
    .map((m: any) => ({ nama: m.nama, ...(invMap.get(m.id) ?? { qty: 0, min: 0 }) }))
    .filter((m) => m.qty <= m.min);

  const deal = custs.filter((c) => c.status === "deal").length;
  const conversion = custs.length ? Math.round((deal / custs.length) * 100) : 0;
  const omzet = ords.reduce((a, o) => a + Number(o.total ?? 0), 0);

  // Rule-based recommendations
  const rec: string[] = [];
  if (topProducts[0]) rec.push(`Produk terlaris: ${topProducts[0].name} (${topProducts[0].qty} pcs). Pertimbangkan jadikan paket andalan/promo.`);
  if (deadlineAlerts.some((a) => a.daysLeft < 0)) rec.push(`Ada ${deadlineAlerts.filter((a) => a.daysLeft < 0).length} order LEWAT deadline — segera tindak lanjuti produksi.`);
  const soon = deadlineAlerts.filter((a) => a.daysLeft >= 0 && a.daysLeft <= 3).length;
  if (soon) rec.push(`${soon} order jatuh tempo ≤3 hari — prioritaskan penyelesaian & QC.`);
  if (lowStock.length) rec.push(`${lowStock.length} bahan menipis (${lowStock.slice(0, 3).map((l) => l.nama).join(", ")}${lowStock.length > 3 ? ", …" : ""}) — jadwalkan restock.`);
  if (conversion < 40 && custs.length >= 5) rec.push(`Conversion lead→deal ${conversion}% masih bisa dinaikkan — perkuat follow-up prospek.`);
  if (rec.length === 0) rec.push("Belum cukup data untuk rekomendasi. Tambahkan order, bahan, dan customer.");

  return {
    topProducts, trend, deadlineAlerts, lowStock, conversion, recommendations: rec,
    totals: { omzet, orders: ords.length, customers: custs.length, leads: custs.filter((c) => c.status === "lead" || c.status === "follow_up").length },
  };
}
