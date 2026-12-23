import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { rp } from "@/lib/format";

export const dynamic = "force-dynamic";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BATAS_BEBAS = 500_000_000; // omzet s.d. Rp500 jt/th bebas PPh Final (orang pribadi UMKM)
const TARIF = 0.005;

export default async function PajakPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const supabase = createClient();
  const year = new Date().getFullYear();

  const { data } = await supabase.from("orders").select("total, order_date").gte("order_date", `${year}-01-01`).lte("order_date", `${year}-12-31`);
  const orders = (data ?? []) as { total: number; order_date: string }[];

  const omzetBulan = Array(12).fill(0);
  for (const o of orders) {
    const m = new Date(o.order_date).getMonth();
    if (m >= 0 && m < 12) omzetBulan[m] += Number(o.total ?? 0);
  }

  let cum = 0;
  const rows = omzetBulan.map((omzet, i) => {
    const cumBefore = cum;
    cum += omzet;
    const kenaBefore = Math.max(0, cumBefore - BATAS_BEBAS);
    const kenaAfter = Math.max(0, cum - BATAS_BEBAS);
    const kena = kenaAfter - kenaBefore;
    const pph = Math.round(kena * TARIF);
    return { bulan: BULAN[i], omzet, kumulatif: cum, kena, pph };
  });
  const totalOmzet = cum;
  const totalPph = rows.reduce((a, r) => a + r.pph, 0);

  return (
    <>
      <Topbar title="Pajak UMKM" subtitle={`Estimasi PPh Final 0,5% — ${year}`} profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Estimasi Pajak UMKM {year}</h2>
          <p className="text-[13px] text-ink-2">PPh Final UMKM <b>0,5%</b> dari omzet. Untuk Wajib Pajak orang pribadi, omzet sampai <b>Rp500 juta/tahun bebas pajak</b> — pajak hanya atas omzet di atas itu.</p>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="card p-4"><div className="text-[12px] font-bold text-ink-2">Total Omzet {year}</div><div className="mt-1 text-[20px] font-extrabold">{rp(totalOmzet)}</div></div>
          <div className="card p-4"><div className="text-[12px] font-bold text-ink-2">Omzet Kena Pajak</div><div className="mt-1 text-[20px] font-extrabold">{rp(Math.max(0, totalOmzet - BATAS_BEBAS))}</div></div>
          <div className="card p-4"><div className="text-[12px] font-bold text-ink-2">Estimasi PPh Final</div><div className="mt-1 text-[20px] font-extrabold text-[#cf3b43]">{rp(totalPph)}</div></div>
        </div>

        <div className="card overflow-hidden p-0">
          <table className="w-full text-[13px]">
            <thead><tr className="bg-navy text-left text-[11px] uppercase text-white">
              <th className="px-[14px] py-3">Bulan</th><th className="px-[14px] py-3 text-right">Omzet</th><th className="px-[14px] py-3 text-right">Kumulatif</th><th className="px-[14px] py-3 text-right">Omzet Kena Pajak</th><th className="px-[14px] py-3 text-right">PPh 0,5%</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.bulan} className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-2.5 font-semibold">{r.bulan}</td>
                  <td className="px-[14px] py-2.5 text-right">{rp(r.omzet)}</td>
                  <td className="px-[14px] py-2.5 text-right text-ink-3">{rp(r.kumulatif)}</td>
                  <td className="px-[14px] py-2.5 text-right">{r.kena > 0 ? rp(r.kena) : "—"}</td>
                  <td className="px-[14px] py-2.5 text-right font-bold">{r.pph > 0 ? rp(r.pph) : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="border-t-2 border-[var(--border-strong)] font-extrabold"><td className="px-[14px] py-3">Total</td><td className="px-[14px] py-3 text-right">{rp(totalOmzet)}</td><td></td><td className="px-[14px] py-3 text-right">{rp(Math.max(0, totalOmzet - BATAS_BEBAS))}</td><td className="px-[14px] py-3 text-right text-[#cf3b43]">{rp(totalPph)}</td></tr></tfoot>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-ink-3">Catatan: estimasi berdasarkan nilai order (omzet). Dasar &amp; tarif pajak bisa berubah mengikuti aturan terbaru — untuk pelaporan resmi, konsultasikan dengan konsultan pajak atau cek aturan PPh Final UMKM terkini.</p>
      </div>
    </>
  );
}
