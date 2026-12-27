"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const fmtDate = (s: string | null) => {
  if (!s) return "-";
  try { return new Date(s).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }); }
  catch { return String(s); }
};

export default function PublicWoPage({ params }: { params: { id: string } }) {
  const [row, setRow] = useState<any>(null);
  const [gallery, setGallery] = useState<{ url: string; filename: string; note?: string | null }[]>([]);
  const [sizeChart, setSizeChart] = useState<{ url: string; note: string | null } | null>(null);
  const [woRekap, setWoRekap] = useState<{ size_label: string; qty: number }[]>([]);
  const [addons, setAddons] = useState<{ product_ref: string | null; label: string; qty: number; unit_price: number; line_total: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("get_public_wo", { p_id: params.id });
        setRow(data ?? null);
      } catch { /* ignore */ }
      try {
        const res = await fetch(`/api/public/order-designs?id=${encodeURIComponent(params.id)}`);
        if (res.ok) { const j = await res.json(); setGallery(Array.isArray(j?.designs) ? j.designs : []); setSizeChart(j?.sizeChart ?? null); setWoRekap(Array.isArray(j?.rekap) ? j.rekap : []); setAddons(Array.isArray(j?.addons) ? j.addons : []); }
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, [params.id]);

  async function kirim(decision: "setuju" | "revisi") {
    if (decision === "revisi" && !note.trim()) { setErr("Tulis dulu bagian yang ingin direvisi."); return; }
    setErr(null); setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("submit_wo_approval", { p_id: params.id, p_decision: decision, p_note: note });
    setBusy(false);
    if (error) { setErr("Gagal mengirim: " + error.message); return; }
    setDone(decision);
  }

  if (loading) return <Center>Memuat…</Center>;
  if (!row) return <Center>Link Work Order tidak valid atau sudah tidak berlaku.</Center>;

  const company = row.perusahaan || "Latitude Project";
  const items: any[] = Array.isArray(row.items) ? row.items : [];
  const sizes: any[] = Array.isArray(row.sizes) ? row.sizes : [];
  const totalPcs = sizes.length || items.reduce((a, b) => a + Number(b.qty ?? 0), 0);
  // Rekap per size: pakai rekap manual bila ada, kalau tidak hitung dari daftar nama
  const rekapShow = woRekap.length
    ? woRekap
    : (() => { const m: Record<string, number> = {}; sizes.forEach((s: any) => { if (s.size) { const k = String(s.size).toUpperCase(); m[k] = (m[k] || 0) + 1; } }); return Object.entries(m).map(([size_label, qty]) => ({ size_label, qty })); })();
  const already = row.wo_status === "setuju" || row.wo_status === "revisi";
  const st = done || row.wo_status;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-3 py-5 sm:px-5 sm:py-8">
      <div className="mx-auto max-w-[560px]">
        <div className="mb-4 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="" className="mx-auto mb-2 h-11 w-auto" />
          <h1 className="text-[19px] font-extrabold">Work Order</h1>
          <p className="text-[13px] text-[#9fb0c9]">{row.work_order_no} · {row.instansi || row.nama_pic}</p>
        </div>

        <button onClick={() => window.print()} className="no-print mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 py-2.5 text-[13px] font-bold text-white hover:bg-white/20">
          ⬇ Download / Simpan PDF
        </button>

        <div className="print-area rounded-2xl bg-white p-4 sm:p-5 shadow-2xl">
          {/* Ringkasan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-[12.5px]">
            <Info label="No. Work Order" value={row.work_order_no} />
            <Info label="Deadline" value={fmtDate(row.deadline)} />
            <Info label="Pemesan" value={row.nama_pic || "-"} />
            <Info label="Instansi" value={row.instansi || "-"} />
            {row.metode_kirim && <Info label="Metode Kirim" value={row.metode_kirim} />}
            {row.alamat_kirim && <Info label="Alamat Kirim" value={row.alamat_kirim} />}
          </div>

          {/* Item produk */}
          <div className="mt-4">
            <div className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#8a97ab]">Produk</div>
            <div className="overflow-x-auto rounded-xl border border-[#e7eaf0]">
              <table className="w-full text-[12.5px]">
                <thead className="bg-[#f4f6f9] text-left text-[11px] uppercase text-[#8a97ab]">
                  <tr><th className="px-3 py-2">Produk</th><th className="px-3 py-2">Bahan</th><th className="px-3 py-2 text-right">Qty</th></tr>
                </thead>
                <tbody>
                  {items.length ? items.map((it, i) => (
                    <tr key={i} className="border-t border-[#eef1f5]">
                      <td className="px-3 py-2 font-semibold">{it.product_name || "-"}</td>
                      <td className="px-3 py-2 text-[#5b6880]">{it.material_name || "-"}</td>
                      <td className="px-3 py-2 text-right font-bold">{it.qty ?? "-"}</td>
                    </tr>
                  )) : <tr><td colSpan={3} className="px-3 py-5 text-center text-[#8a97ab]">Belum ada item.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          {/* Biaya tambahan / add-on */}
          {addons.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#8a97ab]">Biaya Tambahan</div>
              <div className="overflow-hidden rounded-xl border border-[#e7eaf0]">
                {addons.map((a, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 border-b border-[#eef1f5] px-3 py-2 text-[12.5px] last:border-0">
                    <div>
                      <span className="font-semibold text-[#2d3748]">{a.label}</span>
                      {a.product_ref && <span className="text-[#8a97ab]"> · {a.product_ref}</span>}
                      <span className="text-[#8a97ab]"> ({a.qty} × Rp {a.unit_price.toLocaleString("id-ID")})</span>
                    </div>
                    <div className="font-bold text-[#2d3748]">Rp {a.line_total.toLocaleString("id-ID")}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rekap jumlah per size */}
          {rekapShow.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#8a97ab]">Rekap Jumlah per Size</div>
              <div className="flex flex-wrap gap-1.5">
                {rekapShow.map((r, i) => (
                  <span key={i} className="inline-flex items-center gap-1 rounded-lg border border-[#e7eaf0] bg-[#f4f6f9] px-2.5 py-1 text-[12px] font-semibold text-[#2d3748]">
                    {r.size_label} <b className="text-[#0d9488]">{r.qty}</b>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Rincian ukuran / nama */}
          {sizes.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#8a97ab]">Rincian Ukuran & Nama ({totalPcs} pcs)</div>
              <div className="max-h-[260px] overflow-auto rounded-xl border border-[#e7eaf0]">
                <table className="w-full text-[12px]">
                  <thead className="sticky top-0 bg-[#f4f6f9] text-left text-[10.5px] uppercase text-[#8a97ab]">
                    <tr><th className="px-2.5 py-2">No</th><th className="px-2.5 py-2">Nama</th><th className="px-2.5 py-2">Size</th><th className="px-2.5 py-2">No. Pgg</th></tr>
                  </thead>
                  <tbody>
                    {sizes.map((s, i) => (
                      <tr key={i} className="border-t border-[#eef1f5]">
                        <td className="px-2.5 py-1.5">{s.no ?? i + 1}</td>
                        <td className="px-2.5 py-1.5 font-semibold">{s.nama || "-"}</td>
                        <td className="px-2.5 py-1.5"><b>{s.size || "-"}</b></td>
                        <td className="px-2.5 py-1.5">{s.no_punggung || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(row.spec_note || row.size_chart_note) && (
            <div className="mt-4 space-y-2">
              {row.spec_note && <div className="rounded-lg bg-[#f4f6f9] px-3 py-2 text-[12.5px] text-[#2d3748]"><b>Spesifikasi:</b> {row.spec_note}</div>}
              {row.size_chart_note && <div className="rounded-lg bg-[#f4f6f9] px-3 py-2 text-[12.5px] text-[#2d3748]"><b>Catatan ukuran:</b> {row.size_chart_note}</div>}
            </div>
          )}

          {/* Size chart produk */}
          {sizeChart && (
            <div className="mt-4">
              <div className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#8a97ab]">Size Chart Produk</div>
              <div className="overflow-hidden rounded-xl border border-[#e7eaf0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sizeChart.url} alt="Size chart" className="w-full object-contain" />
                {sizeChart.note && <div className="border-t border-[#eef1f5] bg-[#f4f6f9] px-3 py-2 text-[12.5px] text-[#2d3748]">{sizeChart.note}</div>}
              </div>
            </div>
          )}

          {/* Desain mockup final */}
          {gallery.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-[12px] font-bold uppercase tracking-wide text-[#8a97ab]">Desain Mockup Final</div>
              <div className="space-y-2">
                {gallery.map((g, i) => (
                  <div key={i} className="overflow-hidden rounded-xl border border-[#e7eaf0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.url} alt={g.filename} className="w-full object-contain" />
                    {g.note && <div className="border-t border-[#eef1f5] bg-[#f4f6f9] px-3 py-2 text-[12.5px] text-[#2d3748]"><b>Ket:</b> {g.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Approval */}
          <div className="no-print mt-5 border-t border-[#eef1f5] pt-4">
            {(done || already) ? (
              <div className="rounded-xl bg-[#f4f6f9] p-4 text-center">
                <div className="text-[26px]">{st === "setuju" ? "✅" : "📝"}</div>
                <div className="mt-1 text-[15px] font-extrabold text-[#1b2434]">{st === "setuju" ? "Work Order Disetujui" : "Permintaan Revisi Terkirim"}</div>
                <p className="mt-0.5 text-[12.5px] text-[#4a5568]">Terima kasih! Tim {company} akan menindaklanjuti.</p>
              </div>
            ) : (
              <>
                <p className="mb-2 text-[13px] text-[#4a5568]">Mohon cek rincian di atas. Kalau sudah sesuai, klik <b>Setuju</b> agar kami lanjut produksi. Kalau ada yang perlu diubah, tulis catatan lalu <b>Minta Revisi</b>.</p>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="mb-3 w-full rounded-[10px] border border-[#d7dce3] px-3 py-2.5 text-[14px] outline-none focus:border-[#2bb6a3]" placeholder="Catatan / permintaan revisi (opsional)…" />
                {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
                <div className="flex gap-2">
                  <button onClick={() => kirim("setuju")} disabled={busy} className="flex-1 rounded-xl bg-[#2bb6a3] py-3 text-[14px] font-extrabold text-[#06201c] disabled:opacity-60">✓ Setuju Work Order</button>
                  <button onClick={() => kirim("revisi")} disabled={busy} className="rounded-xl border border-[#d7dce3] px-4 py-3 text-[13.5px] font-bold text-[#4a5568]">Minta Revisi</button>
                </div>
              </>
            )}
          </div>
        </div>
        <p className="mt-3 text-center text-[11px] text-[#7f8ea6]">Work Order resmi dari {company}.</p>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#8a97ab]">{label}</div>
      <div className="text-[13px] font-semibold text-[#1b2434]">{value}</div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5">
      <div className="max-w-[440px] rounded-2xl bg-white p-8 text-center shadow-2xl">{children}</div>
    </div>
  );
}
