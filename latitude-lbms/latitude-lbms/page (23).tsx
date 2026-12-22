import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFinance } from "@/lib/finance";
import { Topbar } from "@/components/topbar";
import { AreaChart, BarList, CashflowBars } from "@/components/charts";
import { rpc, tgl } from "@/lib/format";
import { PIPELINE, type Order } from "@/lib/types";

export const dynamic = "force-dynamic";

const DELIVERED = ["pelunasan_pengiriman", "aftersales"];

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [{ data: orders }, { count: custCount }, { count: leadCount }] = await Promise.all([
    supabase.from("orders").select("id, work_order_no, status, total, deadline, customers(instansi, nama_pic)").order("order_date", { ascending: false }),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("customers").select("id", { count: "exact", head: true }).in("status", ["lead", "follow_up"]),
  ]);

  const rows = (orders ?? []) as unknown as Order[];
  const omzet = rows.reduce((a, o) => a + Number(o.total ?? 0), 0);
  const pendapatanDiakui = rows.filter((o) => DELIVERED.includes(o.status)).reduce((a, o) => a + Number(o.total ?? 0), 0);
  const aktif = rows.filter((o) => !DELIVERED.includes(o.status) && o.status !== "inquiry" && o.status !== "konsultasi").length;
  const selesai = rows.filter((o) => DELIVERED.includes(o.status)).length;

  const kpis: { label: string; value: string; tone: string }[] = [
    { label: "Total Penjualan (Omzet)", value: rpc(omzet), tone: "text-teal-2" },
    { label: "Pendapatan Diakui", value: rpc(pendapatanDiakui), tone: "text-[#2f6fd0]" },
    { label: "Order Berjalan", value: String(aktif), tone: "text-ink" },
    { label: "Order Selesai", value: String(selesai), tone: "text-teal-2" },
    { label: "Total Customer", value: String(custCount ?? 0), tone: "text-ink" },
    { label: "Calon Customer (lead)", value: String(leadCount ?? 0), tone: "text-[#c7891a]" },
  ];

  // Ringkasan keuangan untuk Owner
  const fin = await getFinance();
  const saldoKas = fin.kasMasuk - fin.kasKeluar;
  const money: { label: string; value: string; tone: string }[] = [
    { label: "Saldo Kas", value: rpc(saldoKas), tone: saldoKas >= 0 ? "text-[#167a42]" : "text-[#cf3b43]" },
    { label: "Total Piutang (belum dibayar)", value: rpc(fin.piutang), tone: "text-[#cf3b43]" },
    { label: "DP Titipan (order jalan)", value: rpc(fin.dpTitipan), tone: "text-[#2f6fd0]" },
    { label: "Laba Bersih (estimasi)", value: rpc(fin.labaBersih), tone: fin.labaBersih >= 0 ? "text-teal-2" : "text-[#cf3b43]" },
  ];

  // Pengingat deadline: order belum terkirim, diurut dari yang paling mepet
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayMs = 86400000;
  const deadlineRows = rows
    .filter((o) => !DELIVERED.includes(o.status) && o.deadline)
    .map((o) => {
      const d = new Date(o.deadline as string);
      const days = Math.round((d.getTime() - today.getTime()) / dayMs);
      return { o, days };
    })
    .sort((a, b) => a.days - b.days)
    .slice(0, 6);

  // Tren penjualan 6 bulan terakhir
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

  // Komposisi status order
  const statusItems = PIPELINE
    .map((p) => ({ label: p.label, value: rows.filter((o) => o.status === p.key).length }))
    .filter((s) => s.value > 0);

  return (
    <>
      <Topbar title="Dashboard" subtitle="Ringkasan perusahaan" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-5">
          <h2 className="text-[20px] font-extrabold">Dashboard Owner</h2>
          <p className="text-[13px] text-ink-2">Kondisi Latitude Project — data real-time dari database</p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {kpis.map((k) => (
            <div key={k.label} className="card p-[18px]">
              <div className="text-[12.5px] font-bold text-ink-2">{k.label}</div>
              <div className={"mt-2.5 text-[23px] font-extrabold " + k.tone}>{k.value}</div>
            </div>
          ))}
        </div>

        {/* Ringkasan Keuangan Owner */}
        <h3 className="mb-2 mt-6 flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-wallet text-teal" aria-hidden="true" /> Ringkasan Keuangan</h3>
        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {money.map((k) => (
            <div key={k.label} className="card p-[18px]">
              <div className="text-[12px] font-bold text-ink-2">{k.label}</div>
              <div className={"mt-2 text-[20px] font-extrabold " + k.tone}>{k.value}</div>
            </div>
          ))}
        </div>

        {/* Analitik — grafik */}
        <h3 className="mb-2 mt-6 flex items-center gap-2 text-[14.5px] font-extrabold">
          <i className="ti ti-chart-area-line text-teal" aria-hidden="true" /> Analitik
        </h3>
        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <div className="mb-1 flex items-center justify-between">
              <h4 className="text-[13.5px] font-extrabold">Tren Penjualan — 6 bulan</h4>
              <span className="text-[11.5px] text-ink-3">Total order per bulan</span>
            </div>
            <AreaChart points={monthly} />
          </div>
          <div className="card p-5">
            <h4 className="mb-3 text-[13.5px] font-extrabold">Status Order</h4>
            {statusItems.length > 0 ? (
              <BarList items={statusItems} />
            ) : (
              <p className="text-[12.5px] text-ink-3">Belum ada order untuk ditampilkan.</p>
            )}
            <div className="mt-4 border-t border-[var(--border)] pt-4">
              <h4 className="mb-3 text-[13.5px] font-extrabold">Arus Kas</h4>
              <CashflowBars masuk={fin.kasMasuk} keluar={fin.kasKeluar} />
            </div>
          </div>
        </div>

        {/* Pengingat Deadline */}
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
                  <th className="px-[14px] py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((o) => (
                  <tr key={o.id} className="border-t border-[var(--border)]">
                    <td className="px-[14px] py-3 font-bold">{o.work_order_no}</td>
                    <td className="px-[14px] py-3">{o.customers?.instansi ?? o.customers?.nama_pic ?? "-"}</td>
                    <td className="px-[14px] py-3">{o.status}</td>
                    <td className="px-[14px] py-3 text-right font-bold">{rpc(o.total)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-[14px] py-10 text-center text-ink-3">
                      Belum ada order. Tambahkan di menu Sales &amp; Order.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
