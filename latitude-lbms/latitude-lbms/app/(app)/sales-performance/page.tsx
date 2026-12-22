import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { rp, rpc } from "@/lib/format";
import { DELIVERED } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SalesPerformancePage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  const supabase = createClient();
  const company = await getCompany();
  const [{ data: orders }, { data: profiles }] = await Promise.all([
    supabase.from("orders").select("created_by, total, status"),
    supabase.from("profiles").select("id, full_name, role"),
  ]);

  const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.full_name as string]));

  type Agg = { name: string; count: number; omzet: number; diakui: number };
  const map = new Map<string, Agg>();
  for (const o of (orders ?? []) as any[]) {
    const key = o.created_by ?? "none";
    const name = o.created_by ? (nameById.get(o.created_by) ?? "Pengguna") : "Belum tercatat";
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
            Dihitung dari order yang dibuat tiap akun. Komisi estimasi = {rate ? `${rate}% dari omzet` : "atur % komisi di Pengaturan"}.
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
      </div>
    </>
  );
}
