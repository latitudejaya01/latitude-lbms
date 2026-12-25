import { createPublicClient } from "@/lib/supabase/public";
import { rp, tgl } from "@/lib/format";
import { PIPELINE, DELIVERED } from "@/lib/types";

// ISR: halaman status publik di-cache ~30 detik (gratis, cepat; status telat maks 30 dtk).
export const revalidate = 30;

export default async function TrackPage({ params }: { params: { id: string } }) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_public_order_status", { p_id: params.id });
  const row = (Array.isArray(data) ? data[0] : null) as any;

  if (error || !row) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0e1726] p-6 text-center">
        <div className="rounded-2xl bg-white p-8 text-[#1b2434] shadow-xl">
          <div className="text-[18px] font-extrabold">Order tidak ditemukan</div>
          <p className="mt-1 text-[13px] text-ink-2">Link status ini tidak valid atau sudah tidak berlaku.</p>
        </div>
      </div>
    );
  }

  const paid = Number(row.paid ?? 0);
  const total = Number(row.total ?? 0);
  const sisa = total - paid;
  const curIdx = PIPELINE.findIndex((p) => p.key === row.status);
  const lunas = sisa <= 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] p-5">
      <div className="mx-auto max-w-[560px]">
        <div className="mb-4 text-center text-white">
          <div className="text-[18px] font-extrabold tracking-wide">{row.perusahaan ?? "Latitude Project"}</div>
          <div className="text-[12.5px] text-[#9fb0c9]">Status Pesanan</div>
        </div>

        <div className="rounded-2xl bg-white p-6 text-[#1b2434] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#e5e8ee] pb-3">
            <div>
              <div className="text-[11px] font-bold uppercase text-ink-3">No. Pesanan</div>
              <div className="text-[18px] font-extrabold">{row.work_order_no}</div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-bold uppercase text-ink-3">Pelanggan</div>
              <div className="text-[13.5px] font-bold">{row.instansi || row.nama}</div>
            </div>
          </div>

          {/* progress */}
          <div className="py-4">
            <div className="mb-3 text-[12.5px] font-bold text-ink-2">Progress Pengerjaan</div>
            <ol className="flex flex-col gap-0">
              {PIPELINE.map((p, i) => {
                const done = i < curIdx;
                const current = i === curIdx;
                return (
                  <li key={p.key} className="flex items-start gap-3 pb-2.5">
                    <span className={"flex h-6 w-6 flex-none items-center justify-center rounded-full text-[11px] font-extrabold " + (done ? "bg-[#2bb6a3] text-white" : current ? "bg-[#0e1726] text-white" : "border-2 border-[#dfe3ea] text-ink-3")}>
                      {done ? "✓" : i + 1}
                    </span>
                    <span className={"pt-0.5 text-[13px] " + (current ? "font-extrabold" : done ? "text-ink-2" : "text-ink-3")}>
                      {p.label}{DELIVERED.includes(p.key) ? " (selesai & kirim)" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* pembayaran */}
          <div className="rounded-xl bg-[#f4f6f9] p-4">
            <div className="flex justify-between text-[13px]"><span className="text-ink-2">Total</span><b>{rp(total)}</b></div>
            <div className="mt-1 flex justify-between text-[13px]"><span className="text-ink-2">Sudah dibayar</span><b className="text-[#167a42]">{rp(paid)}</b></div>
            <div className="mt-1 flex justify-between border-t border-[#dfe3ea] pt-1.5 text-[14px]">
              <span className="font-bold">{lunas ? "Status" : "Sisa"}</span>
              <b className={lunas ? "text-[#167a42]" : "text-[#cf3b43]"}>{lunas ? "✓ LUNAS" : rp(sisa)}</b>
            </div>
          </div>

          {/* Download dokumen */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={`/wo/${params.id}`} className="rounded-xl border border-[#c7ced9] bg-white py-2.5 text-center text-[12.5px] font-bold text-[#2d3748] hover:bg-[#f4f6f9]">📋 Work Order (PDF)</a>
            <a href={`/invoice/${params.id}`} className="rounded-xl border border-[#c7ced9] bg-white py-2.5 text-center text-[12.5px] font-bold text-[#2d3748] hover:bg-[#f4f6f9]">🧾 Invoice (PDF)</a>
          </div>

          {!lunas && (row.bank_name || row.bank_no) && (
            <div className="mt-3 rounded-xl border border-dashed border-[#c7ced9] p-3 text-[12.5px]">
              <div className="font-bold text-ink-2">Pembayaran transfer ke:</div>
              <div className="mt-0.5">{row.bank_name} <b>{row.bank_no}</b></div>
              <div>a.n. {row.bank_atasnama}</div>
            </div>
          )}

          {(row.resi || row.kurir) && (
            <div className="mt-4 rounded-xl border border-[#c3d8f3] bg-[#eef5ff] px-4 py-3 text-[13px]">
              <div className="font-bold text-[#235aa8]">📦 Pengiriman & Lacak Paket</div>
              {row.kurir && <div className="mt-0.5">Kurir: <b>{row.kurir}</b></div>}
              {row.resi && <div>No. Resi: <b>{row.resi}</b></div>}
              {row.resi && (
                <a
                  href={`https://cekresi.com/?noresi=${encodeURIComponent(String(row.resi))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#235aa8] px-3 py-1.5 text-[12.5px] font-bold text-white"
                >
                  🚚 Lacak Paket Sekarang
                </a>
              )}
            </div>
          )}

          <div className="mt-4 text-center text-[11px] text-ink-3">
            Deadline: {tgl(row.deadline)} · Dibuat: {tgl(row.order_date)}
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] text-[#7f8ea6]">Halaman ini hanya menampilkan status pesanan Anda.</p>
      </div>
    </div>
  );
}
