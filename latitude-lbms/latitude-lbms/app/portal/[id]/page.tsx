"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loyaltyTier } from "@/lib/loyalty";

const rp = (n: number) => "Rp " + Math.round(Number(n ?? 0)).toLocaleString("id-ID");
const fmt = (s: string | null) => { if (!s) return "-"; try { return new Date(s).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }); } catch { return String(s); } };

const STATUS_LABEL: Record<string, string> = {
  lead_masuk: "Baru masuk", penawaran: "Penawaran", deal_dp: "DP / Deal", desain: "Desain",
  produksi: "Produksi", qc: "Quality Control", selesai: "Selesai", pelunasan_pengiriman: "Dikirim", aftersales: "Selesai",
};

export default function PortalPage({ params }: { params: { id: string } }) {
  const [row, setRow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const s = createClient(); const { data } = await s.rpc("get_public_customer_portal", { p_id: params.id }); setRow(data ?? null); }
      catch { /* ignore */ }
      setLoading(false);
    })();
  }, [params.id]);

  if (loading) return <Center>Memuat…</Center>;
  if (!row) return <Center>Link portal tidak valid atau sudah tidak berlaku.</Center>;

  const company = row.perusahaan || "Latitude Project";
  const orders: any[] = Array.isArray(row.orders) ? row.orders : [];
  const tier = loyaltyTier(Number(row.total_belanja ?? 0));

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-8">
      <div className="mx-auto max-w-[620px]">
        <div className="mb-4 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="" className="mx-auto mb-2 h-11 w-auto" />
          <h1 className="text-[19px] font-extrabold">Portal Pelanggan</h1>
          <p className="text-[13px] text-[#9fb0c9]">{row.instansi || row.nama_pic}</p>
        </div>

        {/* Kartu member */}
        <div className="mb-3 rounded-2xl bg-white/90 p-5 shadow-2xl backdrop-blur-xl ring-1 ring-white/40">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#8a97ab]">Member {company}</div>
              <div className="text-[17px] font-extrabold text-[#1b2434]">{row.nama_pic || "-"}</div>
            </div>
            <span className="rounded-full px-3 py-1.5 text-[12px] font-extrabold text-white" style={{ background: tier.color }}>{tier.emoji} {tier.name}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12.5px]">
            <div className="rounded-lg bg-[#f4f6f9] px-3 py-2"><div className="text-[#8a97ab]">Total belanja</div><b>{rp(row.total_belanja)}</b></div>
            <div className="rounded-lg bg-[#f4f6f9] px-3 py-2"><div className="text-[#8a97ab]">Jumlah order</div><b>{row.jumlah_order} order</b></div>
          </div>
        </div>

        {/* Daftar order */}
        <div className="rounded-2xl bg-white/90 p-4 shadow-2xl backdrop-blur-xl ring-1 ring-white/40">
          <div className="mb-2 text-[13px] font-extrabold text-[#1b2434]">Riwayat Pesanan</div>
          {orders.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] text-[#8a97ab]">Belum ada pesanan.</div>
          ) : orders.map((o) => {
            const sisa = Number(o.total ?? 0) - Number(o.paid ?? 0);
            const lunas = sisa <= 0 && Number(o.total ?? 0) > 0;
            return (
              <div key={o.id} className="mb-2.5 rounded-xl border border-[#e7eaf0] p-3">
                <div className="flex items-center justify-between">
                  <div className="text-[13.5px] font-extrabold text-[#1b2434]">{o.work_order_no}</div>
                  <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-[11px] font-bold text-[#3b4fb0]">{STATUS_LABEL[o.status] || o.status}</span>
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#5b6880]">Tanggal {fmt(o.order_date)} · Deadline {fmt(o.deadline)}</div>
                <Stepper status={o.status} />
                <div className="mt-1 flex items-center justify-between text-[12.5px]">
                  <span className="text-[#5b6880]">Total {rp(o.total)}</span>
                  <span className={lunas ? "font-bold text-[#167a42]" : "font-bold text-[#a5292f]"}>{lunas ? "LUNAS" : "Sisa " + rp(sisa)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <a href={`/wo/${o.id}`} className="rounded-lg bg-[#eef2f6] px-2.5 py-1 text-[11.5px] font-semibold text-[#2d3748]">📋 Work Order</a>
                  <a href={`/invoice/${o.id}`} className="rounded-lg bg-[#eef2f6] px-2.5 py-1 text-[11.5px] font-semibold text-[#2d3748]">🧾 Invoice</a>
                  <a href={`/track/${o.id}`} className="rounded-lg bg-[#e7f7f4] px-2.5 py-1 text-[11.5px] font-semibold text-[#1f7a6d]">📦 Status</a>
                  {o.resi && <a href={`https://cekresi.com/?noresi=${encodeURIComponent(String(o.resi))}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#eef5ff] px-2.5 py-1 text-[11.5px] font-semibold text-[#235aa8]">🚚 Lacak</a>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-[11px] text-[#7f8ea6]">Portal resmi pelanggan {company}.</p>
      </div>
    </div>
  );
}

const STEPS = [
  { keys: ["deal_dp"], label: "Deal" },
  { keys: ["desain"], label: "Desain" },
  { keys: ["produksi"], label: "Produksi" },
  { keys: ["qc"], label: "QC" },
  { keys: ["selesai", "pelunasan_pengiriman", "aftersales"], label: "Kirim" },
];
function Stepper({ status }: { status: string }) {
  let cur = -1;
  for (let i = STEPS.length - 1; i >= 0; i--) if (STEPS[i].keys.includes(status)) { cur = i; break; }
  return (
    <div className="mt-2.5 flex items-center">
      {STEPS.map((s, i) => {
        const done = i <= cur;
        return (
          <div key={s.label} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <div className={"h-[2px] flex-1 " + (i === 0 ? "opacity-0" : i <= cur ? "bg-[#2bb6a3]" : "bg-[#e2e6ec]")} />
              <div className={"h-3 w-3 flex-none rounded-full border-2 " + (done ? "border-[#2bb6a3] bg-[#2bb6a3]" : "border-[#d3d9e2] bg-white")} />
              <div className={"h-[2px] flex-1 " + (i === STEPS.length - 1 ? "opacity-0" : i < cur ? "bg-[#2bb6a3]" : "bg-[#e2e6ec]")} />
            </div>
            <div className={"mt-1 text-[9.5px] font-semibold " + (done ? "text-[#1f7a6d]" : "text-[#9aa6b8]")}>{s.label}</div>
          </div>
        );
      })}
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5"><div className="max-w-[440px] rounded-2xl bg-white p-8 text-center shadow-2xl">{children}</div></div>;
}
