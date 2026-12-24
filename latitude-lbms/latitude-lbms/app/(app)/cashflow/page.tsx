import { redirect } from "next/navigation";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { rp } from "@/lib/format";

export const dynamic = "force-dynamic";

const monthKey = (d: string) => (d || "").slice(0, 7);
const monthLabel = (k: string) => {
  const [y, m] = k.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("id-ID", { month: "short", year: "numeric" });
};

export default async function CashflowPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const supabase = createClient();

  const [{ data: payments }, { data: expenses }, { data: orders }, { data: custs }] = await Promise.all([
    supabase.from("payments").select("type, amount, paid_at"),
    supabase.from("expenses").select("amount, expense_date"),
    supabase.from("orders").select("id, work_order_no, total, order_date, due_date, customer_id"),
    supabase.from("customers").select("id, nama_pic, instansi"),
  ]);

  // ===== Arus kas 6 bulan terakhir =====
  const months: string[] = [];
  { const d = new Date(); for (let i = 5; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); months.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); } }
  const masuk = new Map<string, number>(), keluar = new Map<string, number>();
  for (const p of (payments ?? []) as any[]) {
    const k = monthKey(p.paid_at); const amt = Number(p.amount ?? 0);
    if (p.type === "refund") keluar.set(k, (keluar.get(k) ?? 0) + amt);
    else masuk.set(k, (masuk.get(k) ?? 0) + amt);
  }
  for (const e of (expenses ?? []) as any[]) { const k = monthKey(e.expense_date); keluar.set(k, (keluar.get(k) ?? 0) + Number(e.amount ?? 0)); }
  const rows = months.map((k) => { const m = masuk.get(k) ?? 0, kl = keluar.get(k) ?? 0; return { k, masuk: m, keluar: kl, net: m - kl }; });
  const maxVal = Math.max(1, ...rows.map((r) => Math.max(r.masuk, r.keluar)));
  const totMasuk = rows.reduce((a, r) => a + r.masuk, 0), totKeluar = rows.reduce((a, r) => a + r.keluar, 0);

  // ===== Aging piutang =====
  const paidByOrder = new Map<string, number>();
  const { data: payByOrder } = await supabase.from("payments").select("order_id, type, amount");
  for (const p of (payByOrder ?? []) as any[]) { if (p.type === "refund") continue; paidByOrder.set(p.order_id, (paidByOrder.get(p.order_id) ?? 0) + Number(p.amount ?? 0)); }
  const custMap = new Map<string, string>();
  for (const c of (custs ?? []) as any[]) custMap.set(c.id, c.instansi || c.nama_pic || "-");

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const buckets = { belum: { n: 0, v: 0 }, b1: { n: 0, v: 0 }, b2: { n: 0, v: 0 }, b3: { n: 0, v: 0 } };
  const piutangRows: { wo: string; cust: string; sisa: number; hari: number; label: string }[] = [];
  for (const o of (orders ?? []) as any[]) {
    const sisa = Number(o.total ?? 0) - (paidByOrder.get(o.id) ?? 0);
    if (sisa <= 0) continue;
    const due = new Date((o.due_date || o.order_date) + "T00:00:00");
    const hari = Math.floor((today.getTime() - due.getTime()) / 86400000);
    let key: keyof typeof buckets, label: string;
    if (hari <= 0) { key = "belum"; label = "Belum jatuh tempo"; }
    else if (hari <= 30) { key = "b1"; label = "1–30 hari"; }
    else if (hari <= 60) { key = "b2"; label = "31–60 hari"; }
    else { key = "b3"; label = ">60 hari"; }
    buckets[key].n++; buckets[key].v += sisa;
    piutangRows.push({ wo: o.work_order_no, cust: custMap.get(o.customer_id) ?? "-", sisa, hari: Math.max(0, hari), label });
  }
  piutangRows.sort((a, b) => b.hari - a.hari);
  const totPiutang = buckets.belum.v + buckets.b1.v + buckets.b2.v + buckets.b3.v;

  const BK = [
    { k: "belum" as const, label: "Belum jatuh tempo", c: "#2bb6a3" },
    { k: "b1" as const, label: "1–30 hari", c: "#eab54a" },
    { k: "b2" as const, label: "31–60 hari", c: "#ef8f4a" },
    { k: "b3" as const, label: ">60 hari", c: "#e05b4a" },
  ];

  return (
    <>
      <Topbar title="Arus Kas & Piutang" subtitle="Uang masuk/keluar & umur piutang" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        {/* Arus kas */}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[18px] font-extrabold">Arus Kas — 6 Bulan Terakhir</h2>
            <div className="text-[12px] text-ink-2">Masuk <b className="text-[#167a42]">{rp(totMasuk)}</b> · Keluar <b className="text-[#a5292f]">{rp(totKeluar)}</b> · Net <b className={totMasuk - totKeluar >= 0 ? "text-[#167a42]" : "text-[#a5292f]"}>{rp(totMasuk - totKeluar)}</b></div>
          </div>
          <div className="card">
            <div className="flex items-end justify-between gap-3" style={{ height: 160 }}>
              {rows.map((r) => (
                <div key={r.k} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ height: "100%" }}>
                  <div className="flex w-full items-end justify-center gap-1" style={{ height: "100%" }}>
                    <div title={"Masuk " + rp(r.masuk)} style={{ height: `${(r.masuk / maxVal) * 100}%`, width: 14, background: "#2bb6a3", borderRadius: 3, minHeight: r.masuk > 0 ? 3 : 0 }} />
                    <div title={"Keluar " + rp(r.keluar)} style={{ height: `${(r.keluar / maxVal) * 100}%`, width: 14, background: "#e05b4a", borderRadius: 3, minHeight: r.keluar > 0 ? 3 : 0 }} />
                  </div>
                  <div className="text-[10px] text-ink-3">{monthLabel(r.k)}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-4 text-[11px] text-ink-2">
              <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: "#2bb6a3" }} />Uang masuk</span>
              <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: "#e05b4a" }} />Uang keluar</span>
            </div>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[13px] card p-0">
              <thead><tr className="text-left text-[11px] uppercase text-ink-3"><th className="px-4 py-2">Bulan</th><th className="px-4 py-2 text-right">Masuk</th><th className="px-4 py-2 text-right">Keluar</th><th className="px-4 py-2 text-right">Net</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.k} className="border-t border-[var(--border)]">
                    <td className="px-4 py-2 font-semibold">{monthLabel(r.k)}</td>
                    <td className="px-4 py-2 text-right text-[#167a42]">{rp(r.masuk)}</td>
                    <td className="px-4 py-2 text-right text-[#a5292f]">{rp(r.keluar)}</td>
                    <td className={"px-4 py-2 text-right font-bold " + (r.net >= 0 ? "text-[#167a42]" : "text-[#a5292f]")}>{rp(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Aging piutang */}
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[18px] font-extrabold">Aging Piutang</h2>
          <div className="text-[12px] text-ink-2">Total piutang <b className="text-[#a5292f]">{rp(totPiutang)}</b></div>
        </div>
        <div className="mb-3 grid gap-3 sm:grid-cols-4">
          {BK.map((b) => (
            <div key={b.k} className="card">
              <div className="flex items-center gap-2"><span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: b.c }} /><span className="text-[11.5px] font-semibold text-ink-2">{b.label}</span></div>
              <div className="mt-1 text-[17px] font-extrabold" style={{ color: b.c }}>{rp(buckets[b.k].v)}</div>
              <div className="text-[11px] text-ink-3">{buckets[b.k].n} order</div>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] card p-0">
            <thead><tr className="text-left text-[11px] uppercase text-ink-3"><th className="px-4 py-2">Work Order</th><th className="px-4 py-2">Pelanggan</th><th className="px-4 py-2">Umur</th><th className="px-4 py-2 text-right">Sisa Tagihan</th></tr></thead>
            <tbody>
              {piutangRows.slice(0, 50).map((r, i) => (
                <tr key={i} className="border-t border-[var(--border)]">
                  <td className="px-4 py-2 font-bold">{r.wo}</td>
                  <td className="px-4 py-2">{r.cust}</td>
                  <td className="px-4 py-2"><span className={"rounded-full px-2 py-0.5 text-[11px] font-bold " + (r.hari > 60 ? "bg-[#fbe7e8] text-[#a5292f]" : r.hari > 0 ? "bg-[#fff4e5] text-[#9a6412]" : "bg-[#e5f5ec] text-[#167a42]")}>{r.hari > 0 ? `telat ${r.hari} hari` : "belum tempo"}</span></td>
                  <td className="px-4 py-2 text-right font-bold text-[#a5292f]">{rp(r.sisa)}</td>
                </tr>
              ))}
              {piutangRows.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-ink-3">Tidak ada piutang. 🎉</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11.5px] text-ink-3">Umur dihitung dari tanggal jatuh tempo (atau tanggal order bila belum diisi). <Link href="/reminders" className="font-semibold text-teal-2">Tagih via WhatsApp →</Link></p>
      </div>
    </>
  );
}
