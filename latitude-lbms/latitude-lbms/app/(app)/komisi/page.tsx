import { redirect } from "next/navigation";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { rp, tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

const monthLabel = (k: string) => { const [y, m] = k.split("-"); return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("id-ID", { month: "short", year: "numeric" }); };

export default async function KomisiPage({ searchParams }: { searchParams: { bulan?: string } }) {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const supabase = createClient();
  const company = await getCompany();
  const rate = Number(company.komisi_persen || 0);

  const [{ data: orders }, { data: profiles }] = await Promise.all([
    supabase.from("orders").select("id, work_order_no, total, created_by, order_date, status").order("order_date", { ascending: false }),
    supabase.from("profiles").select("id, full_name"),
  ]);
  const nameOf = new Map<string, string>();
  for (const p of (profiles ?? []) as any[]) nameOf.set(p.id, p.full_name || "Tanpa nama");

  // Pilihan bulan (6 terakhir)
  const months: string[] = [];
  { const d = new Date(); for (let i = 0; i < 6; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); months.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); } }
  const bulan = searchParams?.bulan || "";

  let rows = ((orders ?? []) as any[]).map((o) => ({
    id: o.id, wo: o.work_order_no, tgl: o.order_date, omzet: Number(o.total ?? 0),
    sales: o.created_by ? (nameOf.get(o.created_by) ?? "Akun dihapus") : "Belum tercatat",
    komisi: Number(o.total ?? 0) * rate / 100,
  }));
  if (bulan) rows = rows.filter((r) => (r.tgl || "").slice(0, 7) === bulan);

  // Rekap per sales
  const per = new Map<string, { omzet: number; komisi: number; n: number }>();
  for (const r of rows) { const e = per.get(r.sales) ?? { omzet: 0, komisi: 0, n: 0 }; e.omzet += r.omzet; e.komisi += r.komisi; e.n++; per.set(r.sales, e); }
  const rekap = Array.from(per.entries()).map(([sales, v]) => ({ sales, ...v })).sort((a, b) => b.komisi - a.komisi);
  const totalKomisi = rows.reduce((a, r) => a + r.komisi, 0);

  return (
    <>
      <Topbar title="Komisi Sales" subtitle="Hitung komisi per order & per orang" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-extrabold">Komisi {rate ? `(${rate}% dari omzet)` : ""}</h2>
          <div className="text-[12px] text-ink-2">Total komisi: <b className="text-teal-2">{rp(totalKomisi)}</b></div>
        </div>

        {rate === 0 && (
          <div className="mb-3 rounded-xl border border-[#f0d7a0] bg-[#fdf6e7] px-4 py-3 text-[12.5px] text-[#8a6412]">
            Persentase komisi belum diatur. Set <b>% komisi</b> di menu <Link href="/settings" className="font-semibold underline">Pengaturan</Link> agar komisi terhitung.
          </div>
        )}

        {/* Filter bulan */}
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11.5px] font-bold uppercase tracking-wide text-ink-3">Bulan:</span>
          <a href="/komisi" className={"rounded-full px-3 py-1 text-[12px] font-semibold " + (!bulan ? "bg-[var(--navy)] text-white" : "border border-[var(--line)] text-ink-2")}>Semua</a>
          {months.map((k) => (
            <a key={k} href={`/komisi?bulan=${k}`} className={"rounded-full px-3 py-1 text-[12px] font-semibold " + (bulan === k ? "bg-[var(--navy)] text-white" : "border border-[var(--line)] text-ink-2")}>{monthLabel(k)}</a>
          ))}
        </div>

        {/* Rekap per sales */}
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rekap.map((r) => (
            <div key={r.sales} className="card">
              <div className="text-[13.5px] font-extrabold text-[var(--navy)]">{r.sales}</div>
              <div className="mt-1 text-[11.5px] text-ink-3">{r.n} order · omzet {rp(r.omzet)}</div>
              <div className="mt-1 text-[18px] font-extrabold text-teal-2">{rp(r.komisi)}</div>
            </div>
          ))}
          {rekap.length === 0 && <div className="col-span-full rounded-xl border border-dashed border-[var(--line)] px-4 py-6 text-center text-ink-3">Tidak ada order pada periode ini.</div>}
        </div>

        {/* Detail per order */}
        <h3 className="mb-2 text-[14px] font-extrabold">Rincian per Order</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] card p-0">
            <thead><tr className="text-left text-[11px] uppercase text-ink-3"><th className="px-4 py-2">Work Order</th><th className="px-4 py-2">Tanggal</th><th className="px-4 py-2">Sales</th><th className="px-4 py-2 text-right">Omzet</th><th className="px-4 py-2 text-right">Komisi</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-2 font-bold"><Link href={`/orders/${r.id}`} className="text-teal-2 hover:underline">{r.wo}</Link></td>
                  <td className="px-4 py-2 text-ink-2">{tgl(r.tgl)}</td>
                  <td className="px-4 py-2">{r.sales}</td>
                  <td className="px-4 py-2 text-right">{rp(r.omzet)}</td>
                  <td className="px-4 py-2 text-right font-bold text-teal-2">{rp(r.komisi)}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-3">Tidak ada order.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-ink-3">Komisi dihitung dari omzet order per sales (akun pembuat order). Atur % di Pengaturan.</p>
      </div>
    </>
  );
}
