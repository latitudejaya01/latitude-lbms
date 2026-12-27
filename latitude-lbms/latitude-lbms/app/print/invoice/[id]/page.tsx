import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { PrintBar } from "@/components/print-button";
import { rp, tgl } from "@/lib/format";
import { type Order, type OrderItem, type Payment } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function InvoicePrint({ params }: { params: { id: string } }) {
  await requireProfile();
  const supabase = createClient();
  const company = await getCompany();
  const { data: order } = await supabase
    .from("orders")
    .select("id, work_order_no, status, order_date, deadline, total, discount, tax_percent, due_date, customers(instansi, nama_pic, whatsapp, lokasi)")
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as unknown as Order;

  const [{ data: items }, { data: payments }] = await Promise.all([
    supabase.from("order_items").select("id, order_id, product_name, material_name, qty, unit_price, line_total").eq("order_id", o.id),
    supabase.from("payments").select("id, order_id, type, amount, method, paid_at").eq("order_id", o.id),
  ]);
  const its = (items ?? []) as OrderItem[];
  // Biaya tambahan / add-on (toleran bila tabel 0031 belum ada)
  let addons: { product_ref: string | null; label: string; qty: number; unit_price: number; line_total: number }[] = [];
  { const ra = await supabase.from("order_addons").select("product_ref, label, qty, unit_price, line_total, created_at").eq("order_id", o.id).order("created_at", { ascending: true }); if (!ra.error) addons = ((ra.data ?? []) as any[]).map((x) => ({ product_ref: x.product_ref ?? null, label: x.label, qty: Number(x.qty) || 0, unit_price: Number(x.unit_price) || 0, line_total: Number(x.line_total) || 0 })); }
  const paid = ((payments ?? []) as Payment[]).reduce((a, p) => a + Number(p.amount ?? 0), 0);
  const subtotal = Number(o.total ?? 0);
  const disc = Number((o as any).discount ?? 0);
  const taxP = Number((o as any).tax_percent ?? 0);
  const afterDisc = Math.max(0, subtotal - disc);
  const ppn = Math.round(afterDisc * taxP / 100);
  const grand = afterDisc + ppn;
  const sisa = grand - paid;
  const lunas = sisa <= 0;
  const invNo = o.work_order_no.replace("WO", "INV");

  return (
    <div className="p-6">
      <PrintBar title={"Invoice " + invNo} />
      <div className="mx-auto max-w-[820px] rounded bg-white p-9 text-[13px] shadow-[0_2px_14px_rgba(16,24,40,.1)]">
        <div className="flex items-start justify-between border-b-2 border-navy pb-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/latitude-logo.png" alt={company.nama} className="h-12 w-auto" />
            <div>
              <b className="block text-[15px]">{company.nama.toUpperCase()}</b>
              <span className="block text-[11px] text-ink-2">{company.alamat}</span>
              <span className="block text-[11px] text-ink-2">{company.kota}</span>
              <span className="block text-[11px] text-ink-2">{company.kontak}{company.instagram ? " · " + company.instagram : ""}{company.email ? " · " + company.email : ""}</span>
            </div>
          </div>
          <div className="text-right text-[12.5px] text-ink-2">
            <div className="text-[22px] font-extrabold tracking-wide text-navy">INVOICE</div>
            <div>No. <b className="text-ink">{invNo}</b></div>
            <div>Tanggal: <b className="text-ink">{tgl(o.order_date)}</b></div>
            <div>Jatuh tempo: <b className="text-ink">{tgl(o.deadline)}</b></div>
          </div>
        </div>

        <div className="flex justify-between gap-4 py-4">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Ditagihkan kepada</div>
            <b className="text-[14px]">{o.customers?.instansi ?? o.customers?.nama_pic}</b>
            <div className="text-[12.5px] text-ink-2">{o.customers?.nama_pic}</div>
            <div className="text-[12.5px] text-ink-2">{o.customers?.whatsapp}</div>
            <div className="text-[12.5px] text-ink-2">{o.customers?.lokasi}</div>
          </div>
          <div className="text-right">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Work Order</div>
            <b>{o.work_order_no}</b>
            <div className="mt-1">
              <span className={"badge " + (lunas ? "bg-[#e5f5ec] text-[#167a42]" : "bg-[#fbf1dc] text-[#8a5e13]")}>
                {lunas ? "LUNAS" : "BELUM LUNAS"}
              </span>
            </div>
          </div>
        </div>

        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#fafbfc] text-left text-[11px] uppercase tracking-wide text-ink-2">
              <th className="border-b border-[#e6eaf0] p-3">Deskripsi</th>
              <th className="border-b border-[#e6eaf0] p-3 text-right">Qty</th>
              <th className="border-b border-[#e6eaf0] p-3 text-right">Harga</th>
              <th className="border-b border-[#e6eaf0] p-3 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {its.map((it) => (
              <tr key={it.id}>
                <td className="border-b border-[#eef1f6] p-3">
                  <b>{it.product_name}</b>
                  {it.material_name && <div className="text-[11.5px] text-ink-3">Bahan: {it.material_name}</div>}
                </td>
                <td className="border-b border-[#eef1f6] p-3 text-right">{it.qty}</td>
                <td className="border-b border-[#eef1f6] p-3 text-right">{rp(it.unit_price)}</td>
                <td className="border-b border-[#eef1f6] p-3 text-right">{rp(it.line_total)}</td>
              </tr>
            ))}
            {addons.map((a, i) => (
              <tr key={"a" + i}>
                <td className="border-b border-[#eef1f6] p-3">
                  <b>+ {a.label}</b>
                  <div className="text-[11.5px] text-ink-3">Biaya tambahan{a.product_ref ? ` · ${a.product_ref}` : ""}</div>
                </td>
                <td className="border-b border-[#eef1f6] p-3 text-right">{a.qty}</td>
                <td className="border-b border-[#eef1f6] p-3 text-right">{rp(a.unit_price)}</td>
                <td className="border-b border-[#eef1f6] p-3 text-right">{rp(a.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex flex-wrap justify-between gap-5">
          <div className="rounded-lg border border-[#e6eaf0] bg-[#fafbfc] p-3 text-[12.5px] text-ink-2">
            <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Pembayaran — Transfer ke</div>
            <div className="text-[13px] font-extrabold text-ink">BANK {company.bank_name}</div>
            <div className="text-[15px] font-extrabold tracking-wide text-navy">{company.bank_no}</div>
            <div>a.n. <b className="text-ink">{company.bank_atasnama}</b></div>
            <div className="mt-1.5 text-[11px] text-ink-3">Cantumkan No. Invoice pada berita transfer.</div>
          </div>
          <div className="min-w-[240px] flex-1 max-w-[300px]">
            <div className="flex justify-between py-1.5"><span>Subtotal</span><b>{rp(subtotal)}</b></div>
            {disc > 0 && <div className="flex justify-between py-1.5"><span>Diskon</span><b className="text-[#cf3b43]">− {rp(disc)}</b></div>}
            {taxP > 0 && <div className="flex justify-between py-1.5"><span>PPN {taxP}%</span><b>+ {rp(ppn)}</b></div>}
            <div className="flex justify-between border-t border-[#c7ced9] py-1.5 font-bold"><span>Total Tagihan</span><b>{rp(grand)}</b></div>
            <div className="flex justify-between py-1.5"><span>Sudah dibayar</span><b className="text-[#167a42]">{rp(paid)}</b></div>
            {(o as any).due_date && <div className="flex justify-between py-1.5 text-[12px]"><span>Jatuh tempo</span><b>{tgl((o as any).due_date)}</b></div>}
            <div className="mt-1 flex justify-between border-t-2 border-navy pt-2 text-[15px] font-extrabold">
              <span>{lunas ? "Lunas" : "Sisa Tagihan"}</span>
              <b className="text-teal-2">{lunas ? rp(grand) : rp(sisa)}</b>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-dashed border-[#e6eaf0] pt-3 text-[11.5px] text-ink-3">
          Terima kasih atas kepercayaan Anda kepada Latitude Project. Invoice ini dibuat otomatis oleh sistem (LBMS).
        </div>
      </div>
    </div>
  );
}
