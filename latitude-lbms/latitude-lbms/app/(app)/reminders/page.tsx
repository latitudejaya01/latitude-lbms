import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { rp, tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

const DELIVERED = ["pelunasan_pengiriman", "aftersales"];
const normWa = (wa: string | null) => (wa || "").replace(/[^0-9]/g, "").replace(/^0/, "62");

export default async function RemindersPage() {
  const profile = await requireProfile();
  if (!["owner", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();
  const company = await getCompany();

  const [{ data: orders }, { data: pays }] = await Promise.all([
    supabase.from("orders").select("id, work_order_no, status, total, due_date, customers(nama_pic, whatsapp)").order("order_date", { ascending: false }),
    supabase.from("payments").select("order_id, amount"),
  ]);
  const paidBy = new Map<string, number>();
  for (const p of pays ?? []) paidBy.set((p as any).order_id, (paidBy.get((p as any).order_id) ?? 0) + Number((p as any).amount ?? 0));

  const today = new Date().toISOString().slice(0, 10);
  const active = (orders ?? []).filter((o: any) => !DELIVERED.includes(o.status));

  const belumBayar = active.filter((o: any) => (paidBy.get(o.id) ?? 0) <= 0);
  const kurangBayar = active.filter((o: any) => { const p = paidBy.get(o.id) ?? 0; return p > 0 && p < Number(o.total ?? 0); });
  const jatuhTempo = active.filter((o: any) => o.due_date && o.due_date <= today && (paidBy.get(o.id) ?? 0) < Number(o.total ?? 0));

  const waLink = (o: any, kind: "dp" | "lunas") => {
    const nama = o.customers?.nama_pic ?? "Kak";
    const sisa = Number(o.total ?? 0) - (paidBy.get(o.id) ?? 0);
    const msg = kind === "dp"
      ? `Halo ${nama}, pesanan ${o.work_order_no} di ${company.nama} menunggu pembayaran DP (min. 50%) agar bisa kami proses ya. Total ${rp(o.total)}. Terima kasih 🙏`
      : `Halo ${nama}, pesanan ${o.work_order_no} tinggal pelunasan sebesar ${rp(sisa)}. Mohon diselesaikan ya agar pesanan bisa kami kirim/serahkan. Terima kasih 🙏`;
    const wa = normWa(o.customers?.whatsapp);
    return wa ? `https://wa.me/${wa}?text=${encodeURIComponent(msg)}` : null;
  };

  const Section = ({ title, color, rows, kind }: { title: string; color: string; rows: any[]; kind: "dp" | "lunas" }) => (
    <div className="card mb-4 overflow-hidden p-0">
      <div className="flex items-center justify-between px-5 py-3" style={{ background: color + "14" }}>
        <h3 className="text-[14px] font-extrabold" style={{ color }}>{title}</h3>
        <span className="text-[12px] font-bold text-ink-3">{rows.length}</span>
      </div>
      <table className="w-full text-[13px]">
        <thead><tr className="border-t border-[var(--border)] text-left text-[11px] uppercase text-ink-3">
          <th className="px-5 py-2">Work Order</th><th className="px-5 py-2">Customer</th><th className="px-5 py-2 text-right">Sisa</th><th className="px-5 py-2 text-right">Aksi</th>
        </tr></thead>
        <tbody>
          {rows.map((o: any) => {
            const sisa = Number(o.total ?? 0) - (paidBy.get(o.id) ?? 0);
            const link = waLink(o, kind);
            return (
              <tr key={o.id} className="border-t border-[var(--border)]">
                <td className="px-5 py-2.5 font-bold">{o.work_order_no}{o.due_date && <div className="text-[10.5px] font-normal text-ink-3">tempo {tgl(o.due_date)}</div>}</td>
                <td className="px-5 py-2.5">{o.customers?.nama_pic ?? "-"}</td>
                <td className="px-5 py-2.5 text-right font-bold">{rp(sisa)}</td>
                <td className="px-5 py-2.5 text-right">
                  {link ? <a href={link} target="_blank" rel="noreferrer" className="inline-block rounded-lg bg-[#1f9d55] px-3 py-1.5 text-[12px] font-extrabold text-white">Ingatkan via WA</a>
                    : <span className="text-[11.5px] text-ink-3">No. WA kosong</span>}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={4} className="px-5 py-8 text-center text-ink-3">Tidak ada.</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <Topbar title="Pengingat" subtitle="Tagih & ingatkan customer via WhatsApp" profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Pengingat Pembayaran</h2>
          <p className="text-[13px] text-ink-2">Pesan WhatsApp sudah terisi otomatis — tinggal klik &amp; kirim. Pesan terbuka di WhatsApp kamu, belum terkirim sampai kamu tekan kirim.</p>
        </div>
        <Section title="⏰ Jatuh Tempo (lewat tanggal)" color="#cf3b43" rows={jatuhTempo} kind="lunas" />
        <Section title="💰 Belum Bayar / Belum DP" color="#c7891a" rows={belumBayar} kind="dp" />
        <Section title="📋 Kurang Bayar (pelunasan)" color="#2f6fd0" rows={kurangBayar} kind="lunas" />
      </div>
    </>
  );
}
