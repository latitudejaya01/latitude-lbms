import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getInsights } from "@/lib/insights";
import { Topbar } from "@/components/topbar";
import { AiInsight } from "@/components/ai-insight";
import { rp, rpc, tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const ins = await getInsights();
  const tmax = Math.max(...ins.trend.map((t) => t.total), 1);
  const pmax = Math.max(...ins.topProducts.map((p) => p.qty), 1);

  return (
    <>
      <Topbar title="Analisis & AI" subtitle="Otomasi, pengingat & rekomendasi" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <h2 className="mb-1 text-[20px] font-extrabold">Analisis Bisnis</h2>
        <p className="mb-4 text-[13px] text-ink-2">Ringkasan otomatis, pengingat deadline, dan rekomendasi strategis.</p>

        <div className="mb-4"><AiInsight /></div>

        {/* Pengingat deadline */}
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">⏰ Pengingat Deadline (≤ 7 hari)</h3>
            {ins.deadlineAlerts.length ? (
              <div className="flex flex-col gap-2">
                {ins.deadlineAlerts.map((a) => (
                  <div key={a.wo} className="flex items-center justify-between rounded-lg bg-[var(--subtle)] px-3 py-2 text-[13px]">
                    <span><b>{a.wo}</b> · {a.customer}</span>
                    <span className={"badge " + (a.daysLeft < 0 ? "bg-[#fbe7e8] text-[#a5292f]" : a.daysLeft <= 3 ? "bg-[#fbf1dc] text-[#8a5e13]" : "bg-[#e7f0fc] text-[#235aa8]")}>
                      {a.daysLeft < 0 ? `Lewat ${Math.abs(a.daysLeft)} hari` : a.daysLeft === 0 ? "Hari ini" : `${a.daysLeft} hari lagi`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-ink-3">Tidak ada order yang mendekati deadline. 👍</p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">💡 Rekomendasi Otomatis</h3>
            <ul className="flex flex-col gap-2">
              {ins.recommendations.map((r, i) => (
                <li key={i} className="flex gap-2 text-[13px]">
                  <span className="text-teal-2">▸</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Produk terlaris + tren */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">🏆 Produk Terlaris</h3>
            <div className="flex flex-col gap-2.5">
              {ins.topProducts.map((p) => (
                <div key={p.name}>
                  <div className="mb-1 flex justify-between text-[12.5px] font-bold">
                    <span>{p.name}</span>
                    <span className="text-ink-2">{p.qty} pcs · {rpc(p.revenue)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#eef1f6]">
                    <div className="h-full rounded-full bg-teal" style={{ width: `${(p.qty / pmax) * 100}%` }} />
                  </div>
                </div>
              ))}
              {ins.topProducts.length === 0 && <p className="text-[12.5px] text-ink-3">Belum ada data penjualan produk.</p>}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">📈 Tren Penjualan 6 Bulan</h3>
            <div className="flex h-[180px] items-end gap-3">
              {ins.trend.map((t) => (
                <div key={t.month} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <div className="text-[10px] font-bold text-ink-2">{t.total ? rpc(t.total) : ""}</div>
                  <div className="w-full rounded-t bg-navy" style={{ height: `${Math.max((t.total / tmax) * 140, 2)}px` }} />
                  <div className="text-[11px] font-bold text-ink-3">{t.month}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 text-[12px] text-ink-2">Total omzet tercatat: <b>{rp(ins.totals.omzet)}</b> · {ins.totals.orders} order</div>
          </div>
        </div>
      </div>
    </>
  );
}
