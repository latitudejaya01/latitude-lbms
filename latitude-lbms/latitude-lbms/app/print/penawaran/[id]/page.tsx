import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { PrintBar } from "@/components/print-button";
import { rp, tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PenawaranPrint({ params }: { params: { id: string } }) {
  await requireProfile();
  const supabase = createClient();
  const company = await getCompany();

  const { data } = await supabase.from("quotations").select("*").eq("id", params.id).single();
  if (!data) notFound();
  const q = data as any;
  const items = (q.items || []) as { produk: string; qty: number; harga: number }[];

  return (
    <div className="min-h-screen bg-[#f0f2f5] py-6">
      <PrintBar title={"Penawaran " + (q.no ?? "")} />
      <div className="mx-auto max-w-[760px] bg-white p-10 text-[13px] text-black shadow" style={{ minHeight: "1000px" }}>
        <div className="flex items-start justify-between border-b-2 border-navy pb-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/latitude-logo.png" alt="" className="h-12 w-auto" />
            <div>
              <div className="text-[18px] font-extrabold">{company.nama}</div>
              <div className="text-[11px] text-ink-2">{company.alamat}{company.kota ? ", " + company.kota : ""}</div>
              <div className="text-[11px] text-ink-2">{company.kontak}{company.instagram ? " · " + company.instagram : ""}{company.email ? " · " + company.email : ""}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[20px] font-extrabold tracking-wide text-navy">PENAWARAN</div>
            <div className="text-[12px] font-bold">{q.no}</div>
            <div className="text-[11px] text-ink-2">{tgl(q.created_at)}</div>
          </div>
        </div>

        <div className="mt-5 flex justify-between text-[12px]">
          <div>
            <div className="font-bold text-ink-2">Kepada Yth.</div>
            <div className="mt-0.5 text-[14px] font-extrabold">{q.nama}</div>
            {q.instansi && <div>{q.instansi}</div>}
            {q.whatsapp && <div className="text-ink-2">{q.whatsapp}</div>}
          </div>
          {q.valid_until && <div className="text-right"><div className="font-bold text-ink-2">Berlaku sampai</div><div className="font-bold">{tgl(q.valid_until)}</div></div>}
        </div>

        <table className="mt-5 w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="bg-navy text-left text-white">
              <th className="px-3 py-2">No</th><th className="px-3 py-2">Produk</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right">Harga</th><th className="px-3 py-2 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} className="border-b border-[#e3e7ee]">
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2 font-semibold">{it.produk}</td>
                <td className="px-3 py-2 text-right">{it.qty}</td>
                <td className="px-3 py-2 text-right">{rp(it.harga)}</td>
                <td className="px-3 py-2 text-right font-bold">{rp(it.qty * it.harga)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-navy font-extrabold"><td colSpan={4} className="px-3 py-2.5 text-right">TOTAL</td><td className="px-3 py-2.5 text-right text-[15px]">{rp(q.total)}</td></tr>
          </tfoot>
        </table>

        {q.catatan && (
          <div className="mt-5 rounded-lg border border-[#c7ced9] bg-[#fafbfc] p-3 text-[11.5px]">
            <b>Catatan &amp; Ketentuan:</b>
            <div className="mt-1 whitespace-pre-line text-ink-2">{q.catatan}</div>
          </div>
        )}
        <div className="mt-3 text-[11px] text-ink-3">Harga di atas berlaku untuk jumlah &amp; spesifikasi tersebut. DP 50% untuk memulai produksi. Harga dapat berubah bila spesifikasi berbeda.</div>

        <div className="mt-10 flex justify-end">
          <div className="text-center text-[12px]">
            <div>Hormat kami,</div>
            <div className="h-16" />
            <div className="font-extrabold">{company.nama}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
