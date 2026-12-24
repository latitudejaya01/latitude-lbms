import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFinance } from "@/lib/finance";
import { Topbar } from "@/components/topbar";
import { AddPayment } from "@/components/add-payment";
import { AddExpense } from "@/components/add-expense";
import { DeleteFinanceButton } from "@/components/delete-finance-button";
import { EditExpenseButton } from "@/components/edit-expense-button";
import { rp, rpc, tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  const f = await getFinance();

  // Bukti pengeluaran (toleran: kolom bukti_path baru ada di migrasi 0017)
  const supabase = createClient();
  const shownIds = f.expenses.slice(0, 20).map((e) => e.id);
  const buktiById = new Map<string, string | null>();
  if (shownIds.length) {
    const { data: bk } = await supabase.from("expenses").select("id, bukti_path").in("id", shownIds);
    const rows = (bk ?? []) as { id: string; bukti_path: string | null }[];
    const paths = rows.map((r) => r.bukti_path).filter((p): p is string => !!p);
    const sm = new Map<string, string | null>();
    if (paths.length) {
      const { data: sg } = await supabase.storage.from("designs").createSignedUrls(paths, 3600);
      (sg ?? []).forEach((s) => sm.set(s.path as string, s.signedUrl));
    }
    for (const r of rows) if (r.bukti_path) buktiById.set(r.id, sm.get(r.bukti_path) ?? null);
  }
  const orderOpts = f.orders.map((o) => ({ id: o.id, label: `${o.work_order_no} · ${rpc(o.total)}` }));

  const kpis = [
    { l: "Uang Masuk / Kas", v: rpc(f.kasMasuk), c: "text-[#167a42]" },
    { l: "Pendapatan Diakui", v: rpc(f.pendapatanDiakui), c: "text-[#2f6fd0]" },
    { l: "DP Titipan (liabilitas)", v: rpc(f.dpTitipan), c: "text-[#c7891a]" },
    { l: "Piutang", v: rpc(f.piutang), c: "text-[#cf3b43]" },
  ];

  return (
    <>
      <Topbar title="Keuangan" subtitle="Arus kas & laba rugi" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Manajemen Keuangan</h2>
            <p className="text-[13px] text-ink-2">Logika: DP = titipan; pendapatan diakui saat order terkirim.</p>
          </div>
          <div className="flex gap-2">
            <AddExpense />
            <AddPayment orders={orderOpts} />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.l} className="card p-[18px]">
              <div className="text-[12.5px] font-bold text-ink-2">{k.l}</div>
              <div className={"mt-2 text-[19px] font-extrabold " + k.c}>{k.v}</div>
            </div>
          ))}
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">Laba Rugi (akumulatif)</h3>
            <table className="w-full text-[13.5px]">
              <tbody>
                <tr><td className="py-1.5">Pendapatan Diakui</td><td className="py-1.5 text-right font-bold">{rp(f.pendapatanDiakui)}</td></tr>
                <tr><td className="py-1.5 text-ink-2">(−) HPP (kas, kategori HPP)</td><td className="py-1.5 text-right text-[#cf3b43]">({rp(f.hppKas)})</td></tr>
                <tr className="border-t-2 border-[var(--border)]"><td className="py-1.5 font-bold">Laba Kotor (indikatif)</td><td className="py-1.5 text-right font-bold text-[#167a42]">{rp(f.pendapatanDiakui - f.hppKas)}</td></tr>
                <tr><td className="py-1.5 text-ink-2">(−) Beban Operasional</td><td className="py-1.5 text-right text-[#cf3b43]">({rp(f.opex)})</td></tr>
                <tr className="border-t-2 border-[var(--border)]"><td className="py-1.5 font-bold">Laba Bersih (indikatif)</td><td className="py-1.5 text-right text-[15px] font-extrabold text-[#167a42]">{rp(f.pendapatanDiakui - f.hppKas - f.opex)}</td></tr>
              </tbody>
            </table>
            <p className="mt-2 text-[11.5px] text-ink-3">Catatan: HPP memakai pengeluaran kategori HPP (bahan, vendor, sablon, packaging).</p>
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">Arus Kas</h3>
            <table className="w-full text-[13.5px]">
              <tbody>
                <tr><td className="py-1.5">Kas Masuk (pembayaran)</td><td className="py-1.5 text-right font-bold text-[#167a42]">+ {rp(f.kasMasuk)}</td></tr>
                <tr><td className="py-1.5">Kas Keluar (pengeluaran)</td><td className="py-1.5 text-right font-bold text-[#cf3b43]">− {rp(f.kasKeluar)}</td></tr>
                <tr className="border-t-2 border-[var(--border)]"><td className="py-1.5 font-bold">Arus Kas Bersih</td><td className="py-1.5 text-right text-[15px] font-extrabold">{rp(f.kasMasuk - f.kasKeluar)}</td></tr>
              </tbody>
            </table>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-[12px] bg-[var(--subtle)] p-3"><div className="text-[12px] text-ink-2">Omzet (nilai order)</div><div className="text-[16px] font-extrabold">{rpc(f.omzet)}</div></div>
              <div className="rounded-[12px] bg-[var(--subtle)] p-3"><div className="text-[12px] text-ink-2">Total Utang</div><div className="text-[16px] font-extrabold">{rpc(f.utang)}</div></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card">
            <div className="border-b border-[var(--border)] px-[18px] py-[15px]"><h3 className="text-[14.5px] font-extrabold">Pembayaran Terbaru</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <tbody>
                  {f.payments.slice(0, 20).map((p) => (
                    <tr key={p.id} className="border-t border-[var(--border)]">
                      <td className="px-[14px] py-2.5 font-bold">{p.orders?.work_order_no ?? "-"}</td>
                      <td className="px-[14px] py-2.5 capitalize text-ink-2">{p.type}</td>
                      <td className="px-[14px] py-2.5 text-ink-3">{tgl(p.paid_at)}</td>
                      <td className="px-[14px] py-2.5 text-right font-bold text-[#167a42]">{rp(p.amount)}</td>
                      <td className="px-[14px] py-2.5 text-right"><DeleteFinanceButton id={p.id} kind="payment" /></td>
                    </tr>
                  ))}
                  {f.payments.length === 0 && <tr><td className="px-[14px] py-8 text-center text-ink-3" colSpan={5}>Belum ada pembayaran.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="border-b border-[var(--border)] px-[18px] py-[15px]"><h3 className="text-[14.5px] font-extrabold">Pengeluaran Terbaru</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <tbody>
                  {f.expenses.slice(0, 20).map((e) => (
                    <tr key={e.id} className="border-t border-[var(--border)]">
                      <td className="px-[14px] py-2.5">{e.description || e.kategori}{buktiById.get(e.id) && <a href={buktiById.get(e.id)!} target="_blank" rel="noreferrer" className="ml-2 text-[11px] font-bold text-teal-2 hover:underline">📎 bukti</a>}</td>
                      <td className="px-[14px] py-2.5 text-ink-3">{tgl(e.expense_date)}</td>
                      <td className="px-[14px] py-2.5 text-right font-bold text-[#cf3b43]">{rp(e.amount)}</td>
                      <td className="px-[14px] py-2.5 text-right whitespace-nowrap"><EditExpenseButton e={e} /><DeleteFinanceButton id={e.id} kind="expense" /></td>
                    </tr>
                  ))}
                  {f.expenses.length === 0 && <tr><td className="px-[14px] py-8 text-center text-ink-3" colSpan={4}>Belum ada pengeluaran.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
