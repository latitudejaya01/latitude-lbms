import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { rp, rpc } from "@/lib/format";
import { DELIVERED } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SalesPerformancePage({ searchParams }: { searchParams?: { tahun?: string } }) {
  const profile = await requireProfile();
  if (!["owner", "marketing"].includes(profile.role)) redirect("/dashboard");

  const supabase = createClient();
  const company = await getCompany();
  const [{ data: orders }, { data: profiles }] = await Promise.all([
    supabase.from("orders").select("id, created_by, total, status, order_date"),
    supabase.from("profiles").select("id, full_name, role"),
  ]);

  // admin/marketing per order (toleran bila kolom belum ada)
  const mktById = new Map<string, string | null>();
  {
    const { data: mkts } = await supabase.from("orders").select("id, admin_marketing");
    for (const m of (mkts ?? []) as any[]) mktById.set(m.id, (m.admin_marketing ?? "").trim() || null);
  }

  const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.full_name as string]));

  // ====== Capaian omzet per MARKETING, bulanan & tahunan ======
  // Omzet = nilai semua order (sama seperti "Total Omzet" di atas).
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const yearsSet = new Set<number>();
  // marketingName -> year -> number[12]
  const mkt = new Map<string, Map<number, number[]>>();
  for (const o of (orders ?? []) as any[]) {
    if (!o.order_date) continue;
    const d = new Date(o.order_date);
    const yr = d.getFullYear();
    const mo = d.getMonth();
    if (isNaN(yr)) continue;
    yearsSet.add(yr);
    const name = mktById.get(o.id) || "Tanpa marketing";
    if (!mkt.has(name)) mkt.set(name, new Map());
    const byYear = mkt.get(name)!;
    if (!byYear.has(yr)) byYear.set(yr, new Array(12).fill(0));
    byYear.get(yr)![mo] += Number(o.total ?? 0);
  }
  const years = Array.from(yearsSet).sort((a, b) => b - a);
  const curYear = new Date().getFullYear();
  if (!years.includes(curYear)) years.unshift(curYear);
  const selYear = years.includes(Number(searchParams?.tahun)) ? Number(searchParams?.tahun) : years[0];

  // Baris bulanan untuk tahun terpilih
  const monthlyRows = Array.from(mkt.entries())
    .map(([name, byYear]) => {
      const m = byYear.get(selYear) ?? new Array(12).fill(0);
      return { name, months: m, total: m.reduce((a, b) => a + b, 0) };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
  const monthlyTotals = MONTHS.map((_, i) => monthlyRows.reduce((a, r) => a + r.months[i], 0));
  const monthlyGrand = monthlyTotals.reduce((a, b) => a + b, 0);

  // Baris tahunan (semua marketing x semua tahun)
  const yrCols = years.slice().sort((a, b) => a - b);
  const yearlyRows = Array.from(mkt.entries())
    .map(([name, byYear]) => {
      const vals = yrCols.map((y) => (byYear.get(y) ?? []).reduce((a: number, b: number) => a + b, 0));
      return { name, vals, total: vals.reduce((a, b) => a + b, 0) };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
  const yearlyColTotals = yrCols.map((_, i) => yearlyRows.reduce((a, r) => a + r.vals[i], 0));

  type Agg = { name: string; count: number; omzet: number; diakui: number };
  const map = new Map<string, Agg>();
  for (const o of (orders ?? []) as any[]) {
    const mk = mktById.get(o.id); // nama marketing (kolom Marketing) bila ada
    const key = mk ? `mkt:${mk}` : (o.created_by ? `by:${o.created_by}` : "none");
    const name = mk ?? (o.created_by ? (nameById.get(o.created_by) ?? "Pengguna") : "Belum tercatat");
    const a = map.get(key) ?? { name, count: 0, omzet: 0, diakui: 0 };
    a.count += 1;
    a.omzet += Number(o.total ?? 0);
    if (DELIVERED.includes(o.status)) a.diakui += Number(o.total ?? 0);
    map.set(key, a);
  }
  const rows = Array.from(map.values()).sort((a, b) => b.omzet - a.omzet);
  const rate = company.komisi_persen || 0;

  const totalOmzet = rows.reduce((a, r) => a + r.omzet, 0);
  const totalKomisi = rows.reduce((a, r) => a + (r.name === "Belum tercatat" ? 0 : r.omzet * rate / 100), 0);

  return (
    <>
      <Topbar title="Kinerja Sales" subtitle="Performa & estimasi komisi tim sales" profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Kinerja Sales</h2>
          <p className="text-[13px] text-ink-2">
            Dikelompokkan per <b>Marketing</b> tiap order (kalau kosong: akun pembuat). Komisi estimasi = {rate ? `${rate}% dari omzet` : "atur % komisi di Pengaturan"}.
          </p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Total Omzet</div><div className="mt-1.5 text-[19px] font-extrabold text-teal-2">{rpc(totalOmzet)}</div></div>
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Jumlah Sales Aktif</div><div className="mt-1.5 text-[19px] font-extrabold">{rows.filter((r) => r.name !== "Belum tercatat").length}</div></div>
          <div className="card p-[18px]"><div className="text-[12px] font-bold text-ink-2">Estimasi Total Komisi</div><div className="mt-1.5 text-[19px] font-extrabold text-[#c7891a]">{rate ? rpc(totalKomisi) : "—"}</div></div>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">#</th>
                <th className="px-[14px] py-3">Sales</th>
                <th className="px-[14px] py-3 text-right">Jumlah Order</th>
                <th className="px-[14px] py-3 text-right">Omzet</th>
                <th className="px-[14px] py-3 text-right">Pendapatan Diakui</th>
                <th className="px-[14px] py-3 text-right">Estimasi Komisi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.name + i} className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-3 text-ink-3">{r.name === "Belum tercatat" ? "–" : i + 1}</td>
                  <td className="px-[14px] py-3 font-bold">{r.name}{i === 0 && r.name !== "Belum tercatat" && <span className="ml-1">🏆</span>}</td>
                  <td className="px-[14px] py-3 text-right">{r.count}</td>
                  <td className="px-[14px] py-3 text-right font-bold">{rp(r.omzet)}</td>
                  <td className="px-[14px] py-3 text-right text-[#167a42]">{rp(r.diakui)}</td>
                  <td className="px-[14px] py-3 text-right font-bold text-[#c7891a]">{rate && r.name !== "Belum tercatat" ? rp(r.omzet * rate / 100) : "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="px-[14px] py-10 text-center text-ink-3">Belum ada order.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-ink-3">Catatan: order yang dibuat sebelum fitur ini aktif masuk ke "Belum tercatat" karena pembuatnya belum terekam.</p>

        {/* ===== Capaian Omzet Marketing — Bulanan ===== */}
        <div className="mt-8 mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Capaian Omzet Sales / Marketing</h2>
            <p className="text-[13px] text-ink-2">Berdasarkan kolom <b>Marketing</b> tiap order (project dari siapa). Order yang marketing-nya belum diisi masuk ke <b>Tanpa marketing</b> — isi lewat detail customer di CRM.</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {years.map((y) => (
              <a key={y} href={`/sales-performance?tahun=${y}`} className={"rounded-lg border px-3 py-1.5 text-[13px] font-bold " + (y === selYear ? "border-teal-2 bg-teal-2/10 text-teal-2" : "border-[var(--border)] text-ink-2 hover:bg-[var(--hover)]")}>{y}</a>
            ))}
          </div>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-ink-3">
                <th className="sticky left-0 z-10 bg-[var(--elev)] px-[12px] py-3">Marketing</th>
                {MONTHS.map((m) => <th key={m} className="px-2.5 py-3 text-right">{m}</th>)}
                <th className="px-[12px] py-3 text-right">Total {selYear}</th>
              </tr>
            </thead>
            <tbody>
              {monthlyRows.map((r, i) => (
                <tr key={r.name + i} className="border-t border-[var(--border)]">
                  <td className="sticky left-0 z-10 bg-[var(--elev)] px-[12px] py-2.5 font-bold">{r.name}{i === 0 && <span className="ml-1">🏆</span>}</td>
                  {r.months.map((v, mi) => <td key={mi} className={"px-2.5 py-2.5 text-right " + (v > 0 ? "" : "text-ink-3")}>{v > 0 ? rp(v) : "–"}</td>)}
                  <td className="px-[12px] py-2.5 text-right font-extrabold text-teal-2">{rp(r.total)}</td>
                </tr>
              ))}
              {monthlyRows.length === 0 && <tr><td colSpan={14} className="px-[14px] py-10 text-center text-ink-3">Belum ada omzet marketing di tahun {selYear}.</td></tr>}
            </tbody>
            {monthlyRows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-[var(--border)] font-bold">
                  <td className="sticky left-0 z-10 bg-[var(--elev)] px-[12px] py-3">Total</td>
                  {monthlyTotals.map((v, i) => <td key={i} className="px-2.5 py-3 text-right">{v > 0 ? rp(v) : "–"}</td>)}
                  <td className="px-[12px] py-3 text-right text-teal-2">{rp(monthlyGrand)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* ===== Capaian Omzet Marketing — Tahunan ===== */}
        <h3 className="mb-3 mt-7 text-[16px] font-extrabold">Rekap per Tahun</h3>
        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Marketing</th>
                {yrCols.map((y) => <th key={y} className="px-[14px] py-3 text-right">{y}</th>)}
                <th className="px-[14px] py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {yearlyRows.map((r, i) => (
                <tr key={r.name + i} className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-3 font-bold">{r.name}</td>
                  {r.vals.map((v, vi) => <td key={vi} className={"px-[14px] py-3 text-right " + (v > 0 ? "" : "text-ink-3")}>{v > 0 ? rp(v) : "–"}</td>)}
                  <td className="px-[14px] py-3 text-right font-extrabold text-teal-2">{rp(r.total)}</td>
                </tr>
              ))}
              {yearlyRows.length === 0 && <tr><td colSpan={yrCols.length + 2} className="px-[14px] py-10 text-center text-ink-3">Belum ada data.</td></tr>}
            </tbody>
            {yearlyRows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-[var(--border)] font-bold">
                  <td className="px-[14px] py-3">Total</td>
                  {yearlyColTotals.map((v, i) => <td key={i} className="px-[14px] py-3 text-right">{rp(v)}</td>)}
                  <td className="px-[14px] py-3 text-right text-teal-2">{rp(yearlyColTotals.reduce((a, b) => a + b, 0))}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  );
}
