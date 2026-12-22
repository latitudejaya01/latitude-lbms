import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { ReportExport, type ReportRow } from "@/components/report-export";
import { rp, rpc } from "@/lib/format";

export const dynamic = "force-dynamic";

const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function ReportsPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  const supabase = createClient();
  const [{ data: orders }, { data: payments }, { data: expenses }] = await Promise.all([
    supabase.from("orders").select("total, order_date"),
    supabase.from("payments").select("amount, paid_at"),
    supabase.from("expenses").select("amount, expense_date"),
  ]);

  // 12 bulan terakhir
  const now = new Date();
  const months: { key: string; label: string; omzet: number; masuk: number; keluar: number; laba: number }[] = [];
  for (let k = 11; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: `${MON[d.getMonth()]} ${d.getFullYear()}`, omzet: 0, masuk: 0, keluar: 0, laba: 0 });
  }
  const bucket = (dateStr: string | null) => (dateStr ? months.find((m) => m.key === String(dateStr).slice(0, 7)) : undefined);

  for (const o of orders ?? []) { const m = bucket((o as any).order_date); if (m) m.omzet += Number((o as any).total ?? 0); }
  for (const p of payments ?? []) { const m = bucket((p as any).paid_at); if (m) m.masuk += Number((p as any).amount ?? 0); }
  for (const e of expenses ?? []) { const m = bucket((e as any).expense_date); if (m) m.keluar += Number((e as any).amount ?? 0); }
  for (const m of months) m.laba = m.masuk - m.keluar;

  const rows: ReportRow[] = months.map((m) => ({ label: m.label, omzet: m.omzet, masuk: m.masuk, keluar: m.keluar, laba: m.laba }));
  const tot = {
    omzet: rows.reduce((a, r) => a + r.omzet, 0),
    masuk: rows.reduce((a, r) => a + r.masuk, 0),
    keluar: rows.reduce((a, r) => a + r.keluar, 0),
    laba: rows.reduce((a, r) => a + r.laba, 0),
  };

  return (
    <>
      <Topbar title="Laporan" subtitle="Rekap keuangan bulanan" profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Laporan Keuangan Bulanan</h2>
            <p className="text-[13px] text-ink-2">Rekap 12 bulan terakhir — hanya Owner</p>
          </div>
          <ReportExport rows={rows} title="Laporan Keuangan Latitude Project" />
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Total Omzet (12 bln)</div><div className="mt-1.5 text-[19px] font-extrabold text-teal-2">{rpc(tot.omzet)}</div></div>
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Total Kas Masuk</div><div className="mt-1.5 text-[19px] font-extrabold text-[#167a42]">{rpc(tot.masuk)}</div></div>
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Total Kas Keluar</div><div className="mt-1.5 text-[19px] font-extrabold text-[#cf3b43]">{rpc(tot.keluar)}</div></div>
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Laba Kas</div><div className={"mt-1.5 text-[19px] font-extrabold " + (tot.laba >= 0 ? "text-teal-2" : "text-[#cf3b43]")}>{rpc(tot.laba)}</div></div>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Bulan</th>
                <th className="px-[14px] py-3 text-right">Omzet Order</th>
                <th className="px-[14px] py-3 text-right">Kas Masuk</th>
                <th className="px-[14px] py-3 text-right">Kas Keluar</th>
                <th className="px-[14px] py-3 text-right">Laba Kas</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-2.5 font-semibold">{r.label}</td>
                  <td className="px-[14px] py-2.5 text-right">{rp(r.omzet)}</td>
                  <td className="px-[14px] py-2.5 text-right text-[#167a42]">{rp(r.masuk)}</td>
                  <td className="px-[14px] py-2.5 text-right text-[#cf3b43]">{rp(r.keluar)}</td>
                  <td className={"px-[14px] py-2.5 text-right font-bold " + (r.laba >= 0 ? "text-ink" : "text-[#cf3b43]")}>{rp(r.laba)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-strong)] font-extrabold">
                <td className="px-[14px] py-3">TOTAL</td>
                <td className="px-[14px] py-3 text-right">{rp(tot.omzet)}</td>
                <td className="px-[14px] py-3 text-right text-[#167a42]">{rp(tot.masuk)}</td>
                <td className="px-[14px] py-3 text-right text-[#cf3b43]">{rp(tot.keluar)}</td>
                <td className="px-[14px] py-3 text-right">{rp(tot.laba)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-ink-3">Catatan: "Laba Kas" = kas masuk − kas keluar (laba berbasis uang yang benar-benar diterima/dikeluarkan).</p>
      </div>
    </>
  );
}
