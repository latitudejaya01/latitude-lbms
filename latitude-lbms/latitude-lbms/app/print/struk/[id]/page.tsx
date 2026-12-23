import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { PrintBar } from "@/components/print-button";
import { rp, tgl } from "@/lib/format";
import QRCode from "qrcode";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://latitude-lbms.vercel.app";

export const dynamic = "force-dynamic";

export default async function StrukPrint({ params, searchParams }: { params: { id: string }; searchParams: { w?: string } }) {
  await requireProfile();
  const supabase = createClient();
  const company = await getCompany();
  const w = searchParams?.w === "58" ? 58 : 80;
  const widthPx = w === 58 ? 210 : 290;

  const { data: order } = await supabase
    .from("orders")
    .select("id, work_order_no, order_date, total, customers(nama_pic, instansi)")
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as any;

  const [{ data: items }, { data: pays }] = await Promise.all([
    supabase.from("order_items").select("product_name, qty, unit_price, line_total").eq("order_id", o.id),
    supabase.from("payments").select("amount, type").eq("order_id", o.id),
  ]);
  const its = (items ?? []) as any[];
  const paid = (pays ?? []).reduce((a: number, p: any) => a + Number(p.amount ?? 0), 0);
  const total = Number(o.total ?? 0);
  const sisa = total - paid;
  const qr = await QRCode.toDataURL(`${SITE}/track/${o.id}`, { margin: 1, width: 160 });

  return (
    <div className="min-h-screen bg-[#f0f2f5] py-6">
      <PrintBar title={"Struk " + o.work_order_no} />
      <div className="mx-auto bg-white px-3 py-4 font-mono text-[11px] leading-tight text-black shadow" style={{ width: widthPx }}>
        <div className="text-center">
          <div className="text-[14px] font-extrabold">{company.nama}</div>
          {company.alamat && <div className="text-[10px]">{company.alamat}</div>}
          {company.kontak && <div className="text-[10px]">{company.kontak}</div>}
          {company.instagram && <div className="text-[10px]">{company.instagram}</div>}
        </div>
        <Divider />
        <Row l="No" r={o.work_order_no} />
        <Row l="Tgl" r={tgl(o.order_date)} />
        <Row l="Nama" r={o.customers?.nama_pic ?? "-"} />
        {o.customers?.instansi && <Row l="Instansi" r={o.customers.instansi} />}
        <Divider />
        {its.map((it, i) => (
          <div key={i} className="mb-1">
            <div>{it.product_name}</div>
            <div className="flex justify-between">
              <span>{it.qty} x {rp(it.unit_price)}</span>
              <span>{rp(it.line_total)}</span>
            </div>
          </div>
        ))}
        {its.length === 0 && <div className="mb-1">—</div>}
        <Divider />
        <Row l="TOTAL" r={rp(total)} bold />
        <Row l="Dibayar" r={rp(paid)} />
        <Row l={sisa > 0 ? "SISA" : "Status"} r={sisa > 0 ? rp(sisa) : "LUNAS"} bold />
        <Divider />
        {!lunasBank(sisa) && (company.bank_name || company.bank_no) && (
          <div className="text-[10px]">
            <div>Pembayaran transfer:</div>
            <div>{company.bank_name} {company.bank_no}</div>
            <div>a.n. {company.bank_atasnama}</div>
            <Divider />
          </div>
        )}
        <div className="flex flex-col items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR lacak status" width={96} height={96} />
          <div className="text-[9px]">Scan untuk lacak status pesanan</div>
        </div>
        <Divider />
        <div className="text-center text-[10px]">
          <div>Terima kasih 🙏</div>
          <div>Barang/pesanan sudah dicek &amp; sesuai.</div>
          {company.email && <div className="mt-1">{company.email}</div>}
        </div>
        <div className="mt-3 text-center text-[9px] text-gray-500">* Ukuran struk {w}mm. Ganti ke 58mm: tambahkan ?w=58 di URL.</div>
      </div>
    </div>
  );
}

const lunasBank = (sisa: number) => sisa <= 0;

function Row({ l, r, bold }: { l: string; r: string; bold?: boolean }) {
  return (
    <div className={"flex justify-between " + (bold ? "font-extrabold" : "")}>
      <span>{l}</span>
      <span className="text-right">{r}</span>
    </div>
  );
}
function Divider() {
  return <div className="my-1 border-t border-dashed border-black" />;
}
