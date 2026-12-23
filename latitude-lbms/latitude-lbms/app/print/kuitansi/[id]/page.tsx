import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { PrintBar } from "@/components/print-button";
import { rp, tgl, terbilang } from "@/lib/format";

export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<string, string> = {
  dp: "Uang Muka (DP)",
  pelunasan: "Pelunasan",
  refund: "Pengembalian (Refund)",
  lainnya: "Pembayaran",
};

export default async function KuitansiPrint({ params }: { params: { id: string } }) {
  await requireProfile();
  const supabase = createClient();
  const company = await getCompany();

  const { data: pay } = await supabase
    .from("payments")
    .select("id, type, amount, method, paid_at, order_id, orders(work_order_no, total, customers(nama_pic, instansi))")
    .eq("id", params.id)
    .single();
  if (!pay) notFound();
  const p = pay as any;

  const no = "KW-" + String(p.id).slice(0, 8).toUpperCase();
  const customer = p.orders?.customers?.instansi ?? p.orders?.customers?.nama_pic ?? "-";
  const pic = p.orders?.customers?.nama_pic ?? "";
  const amount = Number(p.amount ?? 0);
  const kata = terbilang(amount);

  return (
    <div className="p-6">
      <PrintBar title={"Kuitansi " + no} />
      <div className="mx-auto max-w-[760px] rounded bg-white p-9 text-[13px] text-[#1b2434] shadow-[0_2px_14px_rgba(16,24,40,.1)]">
        {/* Header */}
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
          <div className="text-right">
            <div className="text-[22px] font-extrabold tracking-wide text-navy">KUITANSI</div>
            <div className="text-[12.5px] text-ink-2">No. <b className="text-ink">{no}</b></div>
          </div>
        </div>

        {/* Body */}
        <div className="py-6">
          <table className="w-full text-[13.5px]">
            <tbody>
              <tr>
                <td className="w-[180px] py-2 align-top text-ink-3">Telah terima dari</td>
                <td className="py-2 align-top font-bold">: {customer}{pic && customer !== pic ? ` (${pic})` : ""}</td>
              </tr>
              <tr>
                <td className="py-2 align-top text-ink-3">Uang sejumlah</td>
                <td className="py-2 align-top">
                  <span className="inline-block rounded-md bg-[#f4f6f9] px-3 py-1.5 font-bold capitalize italic">{kata} rupiah</span>
                </td>
              </tr>
              <tr>
                <td className="py-2 align-top text-ink-3">Untuk pembayaran</td>
                <td className="py-2 align-top font-semibold">: {TYPE_LABEL[p.type] ?? "Pembayaran"} — Order {p.orders?.work_order_no ?? ""}</td>
              </tr>
              <tr>
                <td className="py-2 align-top text-ink-3">Metode</td>
                <td className="py-2 align-top capitalize">: {p.method}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Nominal + tanda tangan */}
        <div className="flex items-end justify-between pt-2">
          <div className="rounded-lg border-2 border-navy px-5 py-3">
            <div className="text-[10.5px] font-bold uppercase text-ink-3">Jumlah</div>
            <div className="text-[24px] font-extrabold text-navy">{rp(amount)}</div>
          </div>
          <div className="text-center text-[12.5px]">
            <div className="text-ink-2">{company.kota ? company.kota.split(",")[0] : "Depok"}, {tgl(p.paid_at)}</div>
            <div className="mt-1 text-ink-3">Penerima,</div>
            <div className="h-14" />
            <div className="border-t border-[#c7ced9] pt-1 font-bold">{company.bank_atasnama || company.nama}</div>
          </div>
        </div>

        <p className="mt-6 border-t border-[#e5e8ee] pt-3 text-[10.5px] text-ink-3">
          Kuitansi ini sah sebagai bukti pembayaran. Rekening resmi: {company.bank_name} {company.bank_no} a.n. {company.bank_atasnama}.
        </p>
      </div>
    </div>
  );
}
