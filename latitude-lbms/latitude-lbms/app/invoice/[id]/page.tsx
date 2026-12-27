"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PayOnline } from "@/components/pay-online";

const rp = (n: number) => "Rp " + Math.round(Number(n ?? 0)).toLocaleString("id-ID");
const fmtDate = (s: string | null) => {
  if (!s) return "-";
  try { return new Date(s).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }); }
  catch { return String(s); }
};

export default function PublicInvoicePage({ params }: { params: { id: string } }) {
  const [row, setRow] = useState<any>(null);
  const [addons, setAddons] = useState<{ product_ref: string | null; label: string; qty: number; unit_price: number; line_total: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("get_public_invoice", { p_id: params.id });
        setRow(data ?? null);
      } catch { /* ignore */ }
      try {
        const res = await fetch(`/api/public/order-designs?id=${params.id}`);
        if (res.ok) { const j = await res.json(); setAddons(Array.isArray(j?.addons) ? j.addons : []); }
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, [params.id]);

  if (loading) return <Center>Memuat…</Center>;
  if (!row) return <Center>Link invoice tidak valid atau sudah tidak berlaku.</Center>;

  const company = row.perusahaan || "Latitude Project";
  const items: any[] = Array.isArray(row.items) ? row.items : [];
  const payments: any[] = Array.isArray(row.payments) ? row.payments : [];
  const subtotalItems = items.reduce((a, b) => a + Number(b.line_total ?? 0), 0);
  const subtotalAddons = addons.reduce((a, b) => a + Number(b.line_total ?? 0), 0);
  const subtotal = subtotalItems + subtotalAddons;
  const discount = Number(row.discount ?? 0);
  const total = Number(row.total ?? 0);
  const paid = Number(row.paid ?? 0);
  const sisa = total - paid;
  const lunas = sisa <= 0 && total > 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-3 py-5 sm:px-5 sm:py-8">
      <div className="mx-auto max-w-[560px]">
        <div className="mb-4 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="" className="mx-auto mb-2 h-11 w-auto" />
          <h1 className="text-[19px] font-extrabold">Invoice</h1>
          <p className="text-[13px] text-[#9fb0c9]">{row.work_order_no} · {row.instansi || row.nama_pic}</p>
        </div>

        <button onClick={() => window.print()} className="no-print mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 py-2.5 text-[13px] font-bold text-white hover:bg-white/20">
          ⬇ Download / Simpan PDF
        </button>

        <div className="print-area rounded-2xl bg-white p-4 sm:p-5 shadow-2xl">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[15px] font-extrabold text-[#1b2434]">{company}</div>
              <div className="text-[12px] text-[#5b6880]">Invoice {row.work_order_no}</div>
            </div>
            <span className={"rounded-full px-3 py-1 text-[11.5px] font-extrabold " + (lunas ? "bg-[#e5f5ec] text-[#167a42]" : paid > 0 ? "bg-[#fbf1dc] text-[#8a5e13]" : "bg-[#fbe7e8] text-[#a5292f]")}>
              {lunas ? "LUNAS" : paid > 0 ? "DP / SEBAGIAN" : "BELUM BAYAR"}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px]">
            <div><span className="text-[#8a97ab]">Kepada:</span> <b>{row.nama_pic || "-"}</b></div>
            <div className="text-right"><span className="text-[#8a97ab]">Tanggal:</span> <b>{fmtDate(row.order_date)}</b></div>
            {row.due_date && <div className="col-span-2 text-right"><span className="text-[#8a97ab]">Jatuh tempo:</span> <b>{fmtDate(row.due_date)}</b></div>}
          </div>

          {/* Items */}
          <div className="mt-4 overflow-x-auto rounded-xl border border-[#e7eaf0]">
            <table className="w-full min-w-[320px] text-[12.5px]">
              <thead className="bg-[#f4f6f9] text-left text-[11px] uppercase text-[#8a97ab]">
                <tr><th className="px-3 py-2">Item</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right">Harga</th><th className="px-3 py-2 text-right">Subtotal</th></tr>
              </thead>
              <tbody>
                {items.length ? items.map((it, i) => (
                  <tr key={i} className="border-t border-[#eef1f5]">
                    <td className="px-3 py-2 font-semibold">{it.product_name || "-"}</td>
                    <td className="px-3 py-2 text-right">{it.qty ?? "-"}</td>
                    <td className="px-3 py-2 text-right">{rp(it.unit_price)}</td>
                    <td className="px-3 py-2 text-right font-bold">{rp(it.line_total)}</td>
                  </tr>
                )) : <tr><td colSpan={4} className="px-3 py-5 text-center text-[#8a97ab]">Belum ada item.</td></tr>}
                {addons.map((a, i) => (
                  <tr key={"a" + i} className="border-t border-[#eef1f5] bg-[#fafbfc]">
                    <td className="px-3 py-2"><span className="font-semibold">+ {a.label}</span>{a.product_ref ? <span className="text-[#8a97ab]"> · {a.product_ref}</span> : null}<div className="text-[10.5px] text-[#8a97ab]">biaya tambahan</div></td>
                    <td className="px-3 py-2 text-right">{a.qty}</td>
                    <td className="px-3 py-2 text-right">{rp(a.unit_price)}</td>
                    <td className="px-3 py-2 text-right font-bold">{rp(a.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-3 space-y-1 text-[13px]">
            <Row label="Subtotal" value={rp(subtotal)} />
            {discount > 0 && <Row label="Diskon" value={"- " + rp(discount)} />}
            <div className="flex items-center justify-between border-t border-[#eef1f5] pt-2 text-[15px] font-extrabold">
              <span>Total</span><span>{rp(total)}</span>
            </div>
            <Row label="Sudah dibayar" value={rp(paid)} />
            {!lunas && <div className="flex items-center justify-between font-extrabold text-[#a5292f]"><span>Sisa tagihan</span><span>{rp(sisa)}</span></div>}
          </div>

          {/* Riwayat bayar */}
          {payments.length > 0 && (
            <div className="mt-3 rounded-lg bg-[#f4f6f9] px-3 py-2 text-[12px] text-[#4a5568]">
              <div className="mb-1 font-bold">Riwayat Pembayaran</div>
              {payments.map((p, i) => (
                <div key={i} className="flex justify-between">
                  <span>{fmtDate(p.paid_at)} · {p.method || "-"}</span><span className="font-semibold">{rp(p.amount)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Bayar online (Midtrans) — tampil hanya bila PAY_ONLINE_ENABLED=true di env */}
          <div className="no-print">{!lunas && process.env.PAY_ONLINE_ENABLED === "true" && <PayOnline orderId={params.id} total={total} paid={paid} />}</div>

          {/* Bank */}
          {!lunas && (row.bank_name || row.bank_no) && (
            <div className="mt-3 rounded-xl border border-[#cdeee8] bg-[#e7f7f4] px-4 py-3 text-[13px] text-[#135a50]">
              <div className="font-bold">Pembayaran Transfer</div>
              <div className="mt-0.5">{row.bank_name} <b>{row.bank_no}</b></div>
              <div>a.n. {row.bank_atasnama}</div>
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-[11px] text-[#7f8ea6]">Invoice resmi dari {company}.</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between text-[#4a5568]"><span>{label}</span><span className="font-semibold">{value}</span></div>;
}
function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5">
      <div className="max-w-[440px] rounded-2xl bg-white p-8 text-center shadow-2xl">{children}</div>
    </div>
  );
}
