import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintBar } from "@/components/print-button";
import { rp, tgl } from "@/lib/format";
import { type Order, type OrderItem, type Payment } from "@/lib/types";

export const dynamic = "force-dynamic";

function SecTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 mt-5 rounded-[7px] bg-navy px-3 py-1.5 text-[13px] font-extrabold tracking-wide text-white">{children}</h2>;
}
const cell = "border border-[#c7ced9] p-2 align-top";
const lbl = "border border-[#c7ced9] bg-[#f4f6f9] p-2 font-bold text-ink-2 align-top whitespace-nowrap";

export default async function WOPrint({ params }: { params: { id: string } }) {
  await requireProfile();
  const supabase = createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id, work_order_no, status, order_date, deadline, total, customers(instansi, nama_pic, whatsapp, lokasi)")
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as unknown as Order;

  const [{ data: items }, { data: payments }, { data: names }] = await Promise.all([
    supabase.from("order_items").select("id, order_id, product_name, material_name, qty, unit_price, line_total").eq("order_id", o.id),
    supabase.from("payments").select("id, order_id, type, amount, method, paid_at").eq("order_id", o.id),
    supabase.from("order_name_list").select("no, nama, size").eq("order_id", o.id).order("no", { ascending: true }),
  ]);
  const its = (items ?? []) as OrderItem[];
  const nameRows = (names ?? []) as { no: number | null; nama: string; size: string | null }[];
  const paid = ((payments ?? []) as Payment[]).reduce((a, p) => a + Number(p.amount ?? 0), 0);
  const sisa = Number(o.total ?? 0) - paid;
  const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
  const rekap = SIZES.map((s) => ({ s, n: nameRows.filter((r) => (r.size || "").toUpperCase() === s).length }));
  const totalQty = nameRows.length || its.reduce((a, it) => a + Number(it.qty ?? 0), 0);
  const half = Math.ceil(nameRows.length / 2);
  const leftCol = nameRows.slice(0, half);
  const rightCol = nameRows.slice(half);

  return (
    <div className="p-6">
      <PrintBar title={"Work Order " + o.work_order_no} />
      <div className="mx-auto max-w-[820px] rounded bg-white p-9 text-[12.5px] shadow-[0_2px_14px_rgba(16,24,40,.1)]">
        <div className="flex items-start justify-between border-b-[3px] border-navy pb-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-gradient-to-br from-teal to-teal-2 text-[18px] font-black text-[#06201c]">L</span>
            <div>
              <b className="block text-[15px]">LATITUDE PROJECT</b>
              <span className="block text-[11px] text-ink-2">Konveksi &amp; Custom Apparel · Depok</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-extrabold tracking-wide text-navy">WORK ORDER PRODUKSI</div>
            <div className="text-[11px] text-ink-2">Dokumen Acuan Produksi &amp; Approval Customer</div>
            <div className="mt-1.5 text-[13px] font-extrabold">No. <b className="rounded bg-navy px-2.5 py-0.5 text-white">{o.work_order_no}</b></div>
          </div>
        </div>

        <SecTitle>1. IDENTITAS ORDER</SecTitle>
        <table className="w-full border-collapse">
          <tbody>
            <tr><td className={lbl}>No. Work Order</td><td className={cell}>{o.work_order_no}</td><td className={lbl}>Tanggal Order</td><td className={cell}>{tgl(o.order_date)}</td></tr>
            <tr><td className={lbl}>Customer / Instansi</td><td className={cell}>{o.customers?.instansi ?? "-"}</td><td className={lbl}>PIC &amp; No. HP/WA</td><td className={cell}>{o.customers?.nama_pic} — {o.customers?.whatsapp ?? "-"}</td></tr>
            <tr><td className={lbl}>Jumlah Total</td><td className={cell}>{totalQty} pcs</td><td className={lbl}>Deadline</td><td className={cell}>{tgl(o.deadline)}</td></tr>
            <tr><td className={lbl}>Alamat Pengiriman</td><td className={cell}>{o.customers?.lokasi ?? "-"}</td><td className={lbl}>Metode Kirim</td><td className={cell}>☐ Ambil ☐ Ekspedisi ☐ Kurir</td></tr>
          </tbody>
        </table>

        <SecTitle>2. PRODUK &amp; SPESIFIKASI</SecTitle>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={lbl + " text-left"}>Produk</th>
              <th className={lbl + " text-left"}>Bahan</th>
              <th className={lbl + " text-right"}>Qty</th>
              <th className={lbl + " text-right"}>Harga</th>
            </tr>
          </thead>
          <tbody>
            {its.map((it) => (
              <tr key={it.id}>
                <td className={cell}>{it.product_name}</td>
                <td className={cell}>{it.material_name ?? "—"}</td>
                <td className={cell + " text-right"}>{it.qty}</td>
                <td className={cell + " text-right"}>{rp(it.unit_price)}</td>
              </tr>
            ))}
            {its.length === 0 && <tr><td className={cell} colSpan={4}>—</td></tr>}
          </tbody>
        </table>
        <p className="mt-1.5 text-[11px] italic text-ink-3">Detail model, warna, kerah/manset, benang, label &amp; packing diisi sesuai kesepakatan.</p>

        <SecTitle>3. DETAIL ARTWORK / BORDIR / SABLON</SecTitle>
        <table className="w-full border-collapse">
          <thead><tr><th className={lbl + " text-left"}>Posisi</th><th className={lbl + " text-left"}>Teknik</th><th className={lbl + " text-left"}>Ukuran (cm)</th><th className={lbl + " text-left"}>Keterangan</th></tr></thead>
          <tbody>{[0, 1, 2].map((i) => (<tr key={i}><td className={cell}>&nbsp;</td><td className={cell}></td><td className={cell}></td><td className={cell}></td></tr>))}</tbody>
        </table>

        <SecTitle>4. DATA UKURAN & DAFTAR NAMA</SecTitle>
        {nameRows.length > 0 ? (
          <>
            <div className="mb-2 flex flex-wrap gap-2 text-[11.5px]">
              {rekap.map((r) => (
                <span key={r.s} className="rounded border border-[#c7ced9] bg-[#e3f6f2] px-2 py-0.5 font-bold">
                  {r.s}: {r.n}
                </span>
              ))}
              <span className="rounded border border-[#c7ced9] bg-[#f4f6f9] px-2 py-0.5 font-extrabold">Total: {nameRows.length}</span>
            </div>
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr>
                  <th className={lbl}>No</th><th className={lbl + " text-left"}>Nama</th><th className={lbl}>Size</th><th className={lbl}>Cek</th>
                  <th className={lbl}>No</th><th className={lbl + " text-left"}>Nama</th><th className={lbl}>Size</th><th className={lbl}>Cek</th>
                </tr>
              </thead>
              <tbody>
                {leftCol.map((l, i) => {
                  const r = rightCol[i];
                  return (
                    <tr key={i}>
                      <td className={cell + " text-center text-ink-3"}>{l.no ?? i + 1}</td>
                      <td className={cell}>{l.nama}</td>
                      <td className={cell + " text-center font-bold"}>{l.size}</td>
                      <td className={cell + " text-center"}>☐</td>
                      <td className={cell + " text-center text-ink-3"}>{r ? r.no ?? half + i + 1 : ""}</td>
                      <td className={cell}>{r ? r.nama : ""}</td>
                      <td className={cell + " text-center font-bold"}>{r ? r.size : ""}</td>
                      <td className={cell + " text-center"}>{r ? "☐" : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        ) : (
          <p className="text-[11px] italic text-ink-3">Daftar nama & ukuran belum diinput. Tambahkan di halaman detail order.</p>
        )}

        <SecTitle>5. PEMBAYARAN</SecTitle>
        <table className="w-full border-collapse">
          <tbody>
            <tr><td className={lbl}>Total Nilai Order</td><td className={cell}>{rp(o.total)}</td><td className={lbl}>Sudah Dibayar</td><td className={cell}>{rp(paid)}</td></tr>
            <tr><td className={lbl}>Sisa Pelunasan</td><td className={cell}>{sisa > 0 ? rp(sisa) : "Lunas"}</td><td className={lbl}>Status</td><td className={cell}>{sisa > 0 ? "☐ DP ☑ Belum lunas" : "☑ Lunas"}</td></tr>
          </tbody>
        </table>

        <SecTitle>6. APPROVAL CUSTOMER</SecTitle>
        <div className="mb-2 text-[12px] font-bold">Status desain: ☐ APPROVED – lanjut produksi&nbsp;&nbsp;&nbsp;☐ REVISI</div>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#c7ced9] p-3">
            <div className="mb-8 border-b border-[#eef1f6] pb-1.5 font-extrabold text-navy">CUSTOMER</div>
            <div className="text-[11.5px] text-ink-2">Nama: {o.customers?.nama_pic}</div>
            <div className="mt-2 text-[11.5px] text-ink-2">Tanda tangan &amp; tanggal: _______________</div>
          </div>
          <div className="rounded-lg border border-[#c7ced9] p-3">
            <div className="mb-8 border-b border-[#eef1f6] pb-1.5 font-extrabold text-navy">PIHAK KONVEKSI</div>
            <div className="text-[11.5px] text-ink-2">Nama: _______________</div>
            <div className="mt-2 text-[11.5px] text-ink-2">Tanda tangan &amp; stempel: _______________</div>
          </div>
        </div>

        <div className="mt-6 border-t border-[#eef1f6] pt-2.5 text-center text-[10.5px] text-ink-3">
          Work Order dibuat otomatis oleh Latitude Business Management System (LBMS).
        </div>
      </div>
    </div>
  );
}
