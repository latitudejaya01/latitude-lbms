import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { rp } from "@/lib/format";

export const dynamic = "force-dynamic";

const monthKey = (d: string) => (d || "").slice(0, 7);
const monthLabel = (k: string) => {
  const [y, m] = k.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
};

function topN<T>(map: Map<string, T>, val: (t: T) => number, n: number) {
  return Array.from(map.entries()).sort((a, b) => val(b[1]) - val(a[1])).slice(0, n);
}

export default async function AnalitikPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const supabase = createClient();

  const [{ data: orders }, { data: items }, { data: custs }] = await Promise.all([
    supabase.from("orders").select("id, total, order_date, customer_id, status"),
    supabase.from("order_items").select("product_name, material_name, qty, line_total"),
    supabase.from("customers").select("id, nama_pic, instansi"),
  ]);

  const O = (orders ?? []) as any[];
  const I = (items ?? []) as any[];
  const C = (custs ?? []) as any[];
  const custName = new Map<string, string>();
  for (const c of C) custName.set(c.id, c.instansi || c.nama_pic || "-");

  // ===== Penjualan per bulan (6 bln) =====
  const months: string[] = [];
  { const d = new Date(); for (let i = 5; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); months.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); } }
  const salesByMonth = new Map<string, number>();
  const countByMonth = new Map<string, number>();
  for (const o of O) {
    const k = monthKey(o.order_date);
    salesByMonth.set(k, (salesByMonth.get(k) ?? 0) + Number(o.total ?? 0));
    countByMonth.set(k, (countByMonth.get(k) ?? 0) + 1);
  }
  const salesRows = months.map((k) => ({ k, val: salesByMonth.get(k) ?? 0, n: countByMonth.get(k) ?? 0 }));
  const maxSales = Math.max(1, ...salesRows.map((r) => r.val));
  const totalSales = salesRows.reduce((a, r) => a + r.val, 0);
  const totalOrders = salesRows.reduce((a, r) => a + r.n, 0);

  // ===== Produk terlaris =====
  const prodMap = new Map<string, { qty: number; rev: number }>();
  for (const it of I) {
    const name = (it.product_name as string) || "Lainnya";
    const cur = prodMap.get(name) ?? { qty: 0, rev: 0 };
    cur.qty += Number(it.qty ?? 0); cur.rev += Number(it.line_total ?? 0);
    prodMap.set(name, cur);
  }
  const topProducts = topN(prodMap, (v) => v.qty, 8);
  const maxProdQty = Math.max(1, ...topProducts.map(([, v]) => v.qty));

  // ===== Bahan tersering =====
  const matMap = new Map<string, number>();
  for (const it of I) {
    const name = (it.material_name as string) || "";
    if (!name) continue;
    matMap.set(name, (matMap.get(name) ?? 0) + Number(it.qty ?? 0));
  }
  const topMaterials = topN(matMap, (v) => v, 8);
  const maxMatQty = Math.max(1, ...topMaterials.map(([, v]) => v));

  // ===== Customer teratas =====
  const custSpend = new Map<string, number>();
  for (const o of O) { const id = o.customer_id as string; custSpend.set(id, (custSpend.get(id) ?? 0) + Number(o.total ?? 0)); }
  const topCust = topN(custSpend, (v) => v, 8);
  const maxCust = Math.max(1, ...topCust.map(([, v]) => v));

  // ===== Distribusi status =====
  const statusMap = new Map<string, number>();
  for (const o of O) { const s = (o.status as string) || "lainnya"; statusMap.set(s, (statusMap.get(s) ?? 0) + 1); }
  const statusRows = Array.from(statusMap.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <Topbar title="Laporan & Analitik" subtitle="Ringkasan penjualan, produk, customer & bahan" profile={profile} />
      <div className="w-full max-w-[1000px] p-6 space-y-6">

        {/* KPI */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <div className="card"><div className="text-[11px] uppercase text-ink-3">Penjualan 6 bln</div><div className="mt-1 text-[20px] font-extrabold">{rp(totalSales)}</div></div>
          <div className="card"><div className="text-[11px] uppercase text-ink-3">Jumlah order 6 bln</div><div className="mt-1 text-[20px] font-extrabold">{totalOrders}</div></div>
          <div className="card"><div className="text-[11px] uppercase text-ink-3">Rata-rata / order</div><div className="mt-1 text-[20px] font-extrabold">{rp(totalOrders ? Math.round(totalSales / totalOrders) : 0)}</div></div>
        </div>

        {/* Penjualan bulanan */}
        <div>
          <h2 className="mb-2 text-[16px] font-extrabold">Penjualan — 6 Bulan Terakhir</h2>
          <div className="card">
            <div className="flex items-end justify-between gap-3" style={{ height: 170 }}>
              {salesRows.map((r) => (
                <div key={r.k} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ height: "100%" }}>
                  <div className="text-[10px] font-bold text-ink-2">{r.val > 0 ? rp(r.val).replace("Rp", "") : ""}</div>
                  <div title={rp(r.val)} style={{ height: `${(r.val / maxSales) * 100}%`, width: 30, background: "#2bb6a3", borderRadius: 4, minHeight: r.val > 0 ? 4 : 0 }} />
                  <div className="text-[10px] text-ink-3">{monthLabel(r.k)}</div>
                  <div className="text-[9px] text-ink-3">{r.n} order</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Produk terlaris */}
          <div>
            <h2 className="mb-2 text-[16px] font-extrabold">Produk Terlaris</h2>
            <div className="card space-y-2">
              {topProducts.length === 0 && <div className="py-4 text-center text-[13px] text-ink-3">Belum ada data.</div>}
              {topProducts.map(([name, v]) => (
                <div key={name}>
                  <div className="flex justify-between text-[12.5px]"><span className="truncate font-semibold">{name}</span><span className="text-ink-2">{v.qty} pcs · {rp(v.rev)}</span></div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-2)]"><div className="h-full bg-[#2bb6a3]" style={{ width: `${(v.qty / maxProdQty) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          {/* Bahan tersering */}
          <div>
            <h2 className="mb-2 text-[16px] font-extrabold">Bahan Paling Sering Dipakai</h2>
            <div className="card space-y-2">
              {topMaterials.length === 0 && <div className="py-4 text-center text-[13px] text-ink-3">Belum ada data bahan.</div>}
              {topMaterials.map(([name, qty]) => (
                <div key={name}>
                  <div className="flex justify-between text-[12.5px]"><span className="truncate font-semibold">{name}</span><span className="text-ink-2">{qty}</span></div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-2)]"><div className="h-full bg-[#6c8fd6]" style={{ width: `${(qty / maxMatQty) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          {/* Customer teratas */}
          <div>
            <h2 className="mb-2 text-[16px] font-extrabold">Customer Teratas (Total Belanja)</h2>
            <div className="card space-y-2">
              {topCust.length === 0 && <div className="py-4 text-center text-[13px] text-ink-3">Belum ada data.</div>}
              {topCust.map(([id, v]) => (
                <div key={id}>
                  <div className="flex justify-between text-[12.5px]"><span className="truncate font-semibold">{custName.get(id) ?? "-"}</span><span className="text-ink-2">{rp(v)}</span></div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-2)]"><div className="h-full bg-[#eab54a]" style={{ width: `${(v / maxCust) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          {/* Status order */}
          <div>
            <h2 className="mb-2 text-[16px] font-extrabold">Status Order</h2>
            <div className="card space-y-1.5">
              {statusRows.length === 0 && <div className="py-4 text-center text-[13px] text-ink-3">Belum ada order.</div>}
              {statusRows.map(([s, n]) => (
                <div key={s} className="flex items-center justify-between text-[13px]">
                  <span className="capitalize font-semibold">{s}</span>
                  <span className="rounded-md bg-[var(--bg-2)] px-2 py-0.5 text-[12px] font-bold text-ink-2">{n}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
