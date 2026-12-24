import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFinance } from "@/lib/finance";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { AreaChart, BarList, CashflowBars } from "@/components/charts";
import { StoragePanel } from "@/components/storage-panel";
import { rp, rpc, tgl } from "@/lib/format";
import { PIPELINE, type Order } from "@/lib/types";

export const dynamic = "force-dynamic";

const DELIVERED = ["pelunasan_pengiriman", "aftersales"];

export default async function DashboardPage() {
  const profile = await requireProfile();
  const isOwner = profile.role === "owner";
  const supabase = createClient();

  const [{ data: orders }, { count: custCount }, { count: leadCount }, { data: komplain }] = await Promise.all([
    supabase.from("orders").select("id, work_order_no, status, total, order_date, deadline, customers(instansi, nama_pic)").order("order_date", { ascending: false }),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("customers").select("id", { count: "exact", head: true }).in("status", ["lead", "follow_up"]),
    supabase.from("order_notes").select("id, order_id, body, created_at, orders(work_order_no, customers(instansi, nama_pic))").eq("kind", "komplain").neq("status", "selesai").order("created_at", { ascending: false }),
  ]);

  const rows = (orders ?? []) as unknown as Order[];
  const komplainOpen = (komplain ?? []) as any[];

  // Alert stok bahan menipis
  const [{ data: materials }, { data: inv }] = await Promise.all([
    supabase.from("materials").select("id, nama"),
    supabase.from("inventory").select("material_id, qty_on_hand, min_stock"),
  ]);
  const invMap = new Map<string, { qty: number; min: number }>();
  for (const i of inv ?? []) invMap.set((i as any).material_id, { qty: Number((i as any).qty_on_hand), min: Number((i as any).min_stock) });
  const lowStock = (materials ?? []).filter((m: any) => { const i = invMap.get(m.id); return i && i.qty < i.min; }).map((m: any) => m.nama as string);

  const omzet = rows.reduce((a, o) => a + Number(o.total ?? 0), 0);
  const pendapatanDiakui = rows.filter((o) => DELIVERED.includes(o.status)).reduce((a, o) => a + Number(o.total ?? 0), 0);
  const aktif = rows.filter((o) => !DELIVERED.includes(o.status) && o.status !== "inquiry" && o.status !== "konsultasi").length;
  const selesai = rows.filter((o) => DELIVERED.includes(o.status)).length;

  // Indikator bulan ini vs bulan lalu (data asli)
  const _now = new Date();
  const _mk = (d: string) => (d || "").slice(0, 7);
  const thisMonth = `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, "0")}`;
  const _lm = new Date(_now.getFullYear(), _now.getMonth() - 1, 1);
  const lastMonth = `${_lm.getFullYear()}-${String(_lm.getMonth() + 1).padStart(2, "0")}`;
  const omzetThis = rows.filter((o) => _mk(o.order_date as string) === thisMonth).reduce((a, o) => a + Number(o.total ?? 0), 0);
  const omzetLast = rows.filter((o) => _mk(o.order_date as string) === lastMonth).reduce((a, o) => a + Number(o.total ?? 0), 0);
  const orderThis = rows.filter((o) => _mk(o.order_date as string) === thisMonth).length;
  const orderLast = rows.filter((o) => _mk(o.order_date as string) === lastMonth).length;
  type Delta = { dir: "up" | "down" | "flat"; text: string };
  const pct = (cur: number, prev: number): Delta => {
    if (prev <= 0) return cur > 0 ? { dir: "up", text: "baru" } : { dir: "flat", text: "0%" };
    const d = Math.round(((cur - prev) / prev) * 100);
    return { dir: d > 0 ? "up" : d < 0 ? "down" : "flat", text: (d > 0 ? "+" : "") + d + "%" };
  };
  const omzetDelta = pct(omzetThis, omzetLast);
  const orderDelta = pct(orderThis, orderLast);

  // Keuangan hanya untuk Owner
  const fin = isOwner ? await getFinance() : null;
  const company = isOwner ? await getCompany() : null;

  // Pemakaian storage (owner saja) — toleran kalau fungsi belum ada
  let storageBytes = 0, storageFiles = 0;
  if (isOwner) {
    const { data: su } = await supabase.rpc("storage_usage");
    for (const r of (su ?? []) as any[]) { storageBytes += Number(r.bytes ?? 0); storageFiles += Number(r.files ?? 0); }
  }
  const saldoKas = fin ? fin.kasMasuk - fin.kasKeluar : 0;
  const money = fin
    ? [
        { label: "Saldo Kas", value: rpc(saldoKas), tone: saldoKas >= 0 ? "text-[#167a42]" : "text-[#cf3b43]" },
        { label: "Total Piutang (belum dibayar)", value: rpc(fin.piutang), tone: "text-[#cf3b43]" },
        { label: "DP Titipan (order jalan)", value: rpc(fin.dpTitipan), tone: "text-[#2f6fd0]" },
        { label: "Laba Bersih (estimasi)", value: rpc(fin.labaBersih), tone: fin.labaBersih >= 0 ? "text-teal-2" : "text-[#cf3b43]" },
      ]
    : [];

  const kpis: { label: string; value: string; tone: string; delta?: Delta }[] = [
    ...(isOwner ? [{ label: "Total Penjualan (Omzet)", value: rpc(omzet), tone: "text-teal-2", delta: omzetDelta }] : []),
    ...(isOwner ? [{ label: "Pendapatan Diakui", value: rpc(pendapatanDiakui), tone: "text-[#2f6fd0]" }] : []),
    { label: "Order Berjalan", value: String(aktif), tone: "text-ink", delta: orderDelta },
    { label: "Order Selesai", value: String(selesai), tone: "text-teal-2" },
    { label: "Total Customer", value: String(custCount ?? 0), tone: "text-ink" },
    { label: "Calon Customer (lead)", value: String(leadCount ?? 0), tone: "text-[#c7891a]" },
  ];

  // ===== PERLU PERHATIAN =====
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayMs = 86400000;
  const daysTo = (d: string) => Math.round((new Date(d).getTime() - today.getTime()) / dayMs);

  const lateOrders = rows
    .filter((o) => !DELIVERED.includes(o.status) && o.deadline && daysTo(o.deadline as string) < 0)
    .sort((a, b) => daysTo(a.deadline as string) - daysTo(b.deadline as string));
  const soonOrders = rows
    .filter((o) => !DELIVERED.includes(o.status) && o.deadline && daysTo(o.deadline as string) >= 0 && daysTo(o.deadline as string) <= 2);

  const paidByOrder = new Map<string, number>();
  if (fin) for (const p of fin.payments) paidByOrder.set(p.order_id, (paidByOrder.get(p.order_id) ?? 0) + Number(p.amount ?? 0));
  const piutangOverdue = fin
    ? rows.filter((o) => {
        const sisa = Number(o.total ?? 0) - (paidByOrder.get(o.id) ?? 0);
        return sisa > 0 && o.deadline && daysTo(o.deadline as string) < 0 && !DELIVERED.includes(o.status);
      })
    : [];

  const tiles = [
    { label: "Order Telat", n: lateOrders.length, cls: "bg-[#fbe7e8] text-[#a5292f]", icon: "ti-alarm" },
    { label: "Deadline ≤ 2 hari", n: soonOrders.length, cls: "bg-[#fbf1dc] text-[#8a5e13]", icon: "ti-clock-exclamation" },
    { label: "Komplain Terbuka", n: komplainOpen.length, cls: "bg-[#f3e8fc] text-[#7b3fa0]", icon: "ti-alert-triangle" },
    ...(isOwner ? [{ label: "Piutang Jatuh Tempo", n: piutangOverdue.length, cls: "bg-[#e7f0fc] text-[#235aa8]", icon: "ti-cash" }] : []),
  ];
  const totalPerhatian = lateOrders.length + soonOrders.length + komplainOpen.length + (isOwner ? piutangOverdue.length : 0);

  // Deadline terdekat (umum)
  const deadlineRows = rows
    .filter((o) => !DELIVERED.includes(o.status) && o.deadline)
    .map((o) => ({ o, days: daysTo(o.deadline as string) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 6);

  // Tren penjualan 6 bulan (hanya Owner — angka rupiah)
  const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthly: { key: string; label: string; value: number }[] = [];
  const nowD = new Date();
  for (let k = 5; k >= 0; k--) {
    const d = new Date(nowD.getFullYear(), nowD.getMonth() - k, 1);
    monthly.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: MON[d.getMonth()], value: 0 });
  }
  for (const o of rows) {
    if (!o.order_date) continue;
    const m = monthly.find((x) => x.key === String(o.order_date).slice(0, 7));
    if (m) m.value += Number(o.total ?? 0);
  }

  const statusItems = PIPELINE
    .map((p) => ({ label: p.label, value: rows.filter((o) => o.status === p.key).length }))
    .filter((s) => s.value > 0);

  return (
    <>
      <Topbar title="Dashboard" subtitle="Ringkasan perusahaan" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-5">
          <h2 className="text-[20px] font-extrabold">Dashboard {isOwner ? "Owner" : ""}</h2>
          <p className="text-[13px] text-ink-2">Kondisi Latitude Project — data real-time dari database</p>
        </div>

        {/* ===== PERLU PERHATIAN ===== */}
        <div className="mb-5 card p-5">
          <h3 className="mb-3 flex items-center gap-2 text-[14.5px] font-extrabold">
            <i className="ti ti-bell-ringing text-teal" aria-hidden="true" /> Perlu Perhatian
            {totalPerhatian > 0 && <span className="badge bg-[#fbe7e8] text-[#a5292f]">{totalPerhatian}</span>}
          </h3>
          <div className={"grid grid-cols-2 gap-3 " + (isOwner ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
            {tiles.map((t) => (
              <div key={t.label} className="rounded-xl border border-[var(--border)] p-3">
                <div className={"mb-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg " + t.cls}>
                  <i className={"ti " + t.icon + " text-[15px]"} aria-hidden="true" />
                </div>
                <div className="text-[22px] font-extrabold leading-none">{t.n}</div>
                <div className="mt-1 text-[11.5px] font-semibold text-ink-3">{t.label}</div>
              </div>
            ))}
          </div>

          {totalPerhatian > 0 ? (
            <div className="mt-3 divide-y divide-[var(--border)]">
              {lateOrders.slice(0, 4).map((o) => (
                <Link key={"l" + o.id} href={`/orders/${o.id}`} className="flex items-center justify-between py-2 hover:bg-teal/5">
                  <span className="text-[12.5px]"><b className="text-teal-2">{o.work_order_no}</b> · {o.customers?.instansi ?? o.customers?.nama_pic ?? "-"}</span>
                  <span className="badge bg-[#fbe7e8] text-[#a5292f]">Telat {Math.abs(daysTo(o.deadline as string))} hari</span>
                </Link>
              ))}
              {komplainOpen.slice(0, 4).map((k) => (
                <Link key={"k" + k.id} href={`/orders/${k.order_id}`} className="flex items-center justify-between py-2 hover:bg-teal/5">
                  <span className="truncate text-[12.5px]"><b className="text-teal-2">{k.orders?.work_order_no ?? "Order"}</b> · {k.body}</span>
                  <span className="badge ml-2 flex-none bg-[#f3e8fc] text-[#7b3fa0]">Komplain</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[12.5px] text-ink-3">Semua aman — tidak ada yang mendesak saat ini. 🎉</p>
          )}
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {kpis.map((k) => (
            <div key={k.label} className="card stat-accent p-[18px] pl-[22px]">
              <div className="text-[11.5px] font-bold uppercase tracking-wide text-ink-3">{k.label}</div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className={"text-[23px] font-extrabold leading-none " + k.tone}>{k.value}</div>
                {k.delta && (
                  <span className={"delta " + (k.delta.dir === "up" ? "delta-up" : k.delta.dir === "down" ? "delta-down" : "delta-flat")}>
                    {k.delta.dir === "up" ? "▲" : k.delta.dir === "down" ? "▼" : "•"} {k.delta.text}
                  </span>
                )}
              </div>
              {k.delta && <div className="mt-1 text-[10.5px] text-ink-3">vs bulan lalu</div>}
            </div>
          ))}
        </div>

        {/* Ringkasan Keuangan — HANYA OWNER */}
        {isOwner && fin && (
          <>
            <h3 className="mb-2 mt-6 flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-wallet text-teal" aria-hidden="true" /> Ringkasan Keuangan</h3>
            <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {money.map((k) => (
                <div key={k.label} className="card p-[18px]">
                  <div className="text-[12px] font-bold text-ink-2">{k.label}</div>
                  <div className={"mt-2 text-[20px] font-extrabold " + k.tone}>{k.value}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Target Omzet Bulan Ini — Owner */}
        {isOwner && company && company.target_bulanan > 0 && (() => {
          const bulanIni = monthly[monthly.length - 1]?.value ?? 0;
          const pct = Math.min(100, Math.round((bulanIni / company.target_bulanan) * 100));
          return (
            <div className="mb-4 card p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-target-arrow text-teal" aria-hidden="true" /> Target Omzet Bulan Ini</h3>
                <span className="text-[12.5px] text-ink-2"><b className="text-ink">{rp(bulanIni)}</b> / {rp(company.target_bulanan)} <b className={pct >= 100 ? "text-[#167a42]" : "text-teal-2"}>({pct}%)</b></span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--track)]">
                <div className={"bar-fill h-full rounded-full " + (pct >= 100 ? "bg-[#167a42]" : "bg-teal")} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-[11.5px] text-ink-3">{pct >= 100 ? "🎉 Target tercapai! Mantap." : `Kurang ${rp(company.target_bulanan - bulanIni)} lagi untuk capai target.`}</p>
            </div>
          );
        })()}

        {/* Analitik */}
        <h3 className="mb-2 mt-6 flex items-center gap-2 text-[14.5px] font-extrabold">
          <i className="ti ti-chart-area-line text-teal" aria-hidden="true" /> Analitik
        </h3>
        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {isOwner && (
            <div className="card p-5">
              <div className="mb-1 flex items-center justify-between">
                <h4 className="text-[13.5px] font-extrabold">Tren Penjualan — 6 bulan</h4>
                <span className="text-[11.5px] text-ink-3">Total order per bulan</span>
              </div>
              <AreaChart points={monthly} />
            </div>
          )}
          <div className="card p-5">
            <h4 className="mb-3 text-[13.5px] font-extrabold">Status Order</h4>
            {statusItems.length > 0 ? (
              <BarList items={statusItems} />
            ) : (
              <p className="text-[12.5px] text-ink-3">Belum ada order untuk ditampilkan.</p>
            )}
            {isOwner && fin && (
              <div className="mt-4 border-t border-[var(--border)] pt-4">
                <h4 className="mb-3 text-[13.5px] font-extrabold">Arus Kas</h4>
                <CashflowBars masuk={fin.kasMasuk} keluar={fin.kasKeluar} />
              </div>
            )}
          </div>
        </div>

        {/* Deadline Terdekat */}
        <div className="mb-4 card">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-[18px] py-[15px]">
            <h3 className="flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-clock-hour-4 text-teal" aria-hidden="true" /> Deadline Terdekat</h3>
            <Link href="/orders" className="text-[12px] font-semibold text-teal-2">Lihat semua</Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {deadlineRows.map(({ o, days }) => {
              const late = days < 0;
              const soon = days >= 0 && days <= 3;
              const tone = late ? "bg-[#fbe7e8] text-[#a5292f]" : soon ? "bg-[#fbf1dc] text-[#8a5e13]" : "bg-[#eef1f6] text-ink-2";
              const ket = late ? `Telat ${Math.abs(days)} hari` : days === 0 ? "Hari ini" : `${days} hari lagi`;
              return (
                <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between px-[18px] py-3 hover:bg-teal/5">
                  <div>
                    <div className="text-[13px] font-bold text-teal-2">{o.work_order_no}</div>
                    <div className="text-[11.5px] text-ink-3">{o.customers?.instansi ?? o.customers?.nama_pic ?? "-"} · {tgl(o.deadline)}</div>
                  </div>
                  <span className={"badge " + tone}>{ket}</span>
                </Link>
              );
            })}
            {deadlineRows.length === 0 && (
              <div className="px-[18px] py-8 text-center text-[13px] text-ink-3">Tidak ada order dengan deadline aktif. 🎉</div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-[18px] py-[15px]">
            <h3 className="flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-history text-teal" aria-hidden="true" /> Order Terbaru</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                  <th className="px-[14px] py-3">Work Order</th>
                  <th className="px-[14px] py-3">Pelanggan</th>
                  <th className="px-[14px] py-3">Status</th>
                  {isOwner && <th className="px-[14px] py-3 text-right">Total</th>}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((o) => (
                  <tr key={o.id} className="border-t border-[var(--border)]">
                    <td className="px-[14px] py-3 font-bold">{o.work_order_no}</td>
                    <td className="px-[14px] py-3">{o.customers?.instansi ?? o.customers?.nama_pic ?? "-"}</td>
                    <td className="px-[14px] py-3">{o.status}</td>
                    {isOwner && <td className="px-[14px] py-3 text-right font-bold">{rpc(o.total)}</td>}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={isOwner ? 4 : 3} className="px-[14px] py-10 text-center text-ink-3">
                      Belum ada order. Tambahkan di menu Sales &amp; Order.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {lowStock.length > 0 && (
          <div className="mt-5 rounded-xl border border-[#f3c7cb] bg-[#fdecee] px-4 py-3 text-[13px] text-[#a5292f]">
            <b>{lowStock.length} bahan menipis</b> di bawah stok minimum: {lowStock.join(", ")}. <a href="/inventory" className="font-bold underline">Cek Inventory →</a>
          </div>
        )}

        {isOwner && (
          <div className="mt-5">
            <StoragePanel bytes={storageBytes} files={storageFiles} />
          </div>
        )}
      </div>
    </>
  );
}
