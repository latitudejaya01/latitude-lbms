"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ApprovalPage({ params }: { params: { id: string } }) {
  const [row, setRow] = useState<any>(null);
  const [gallery, setGallery] = useState<{ url: string; filename: string; note?: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("get_public_approval", { p_id: params.id });
        setRow(Array.isArray(data) ? data[0] : data);
      } catch { /* ignore */ }
      try {
        const res = await fetch(`/api/public/order-designs?id=${encodeURIComponent(params.id)}`);
        if (res.ok) { const j = await res.json(); setGallery(Array.isArray(j?.designs) ? j.designs : []); }
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, [params.id]);

  async function kirim(decision: "setuju" | "revisi") {
    if (decision === "revisi" && !note.trim()) { setErr("Tulis dulu bagian yang ingin direvisi."); return; }
    setErr(null); setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("submit_design_approval", { p_id: params.id, p_decision: decision, p_note: note });
    setBusy(false);
    if (error) { setErr("Gagal mengirim: " + error.message); return; }
    setDone(decision === "setuju" ? "disetujui" : "revisi");
  }

  if (loading) return <Center>Memuat…</Center>;
  if (!row) return <Center>Link approval tidak valid atau sudah tidak berlaku.</Center>;

  const company = row.perusahaan || "Latitude Project";
  const already = row.design_status === "disetujui" || row.design_status === "revisi";

  if (done || already) {
    const st = done || row.design_status;
    return (
      <Center>
        <div className="text-[30px]">{st === "disetujui" ? "✅" : "📝"}</div>
        <h2 className="mt-2 text-[18px] font-extrabold">{st === "disetujui" ? "Desain Disetujui" : "Permintaan Revisi Terkirim"}</h2>
        <p className="mt-1 text-[13px] text-[#4a5568]">Terima kasih! Status sudah kami terima dan tim {company} akan menindaklanjuti.</p>
      </Center>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-8">
      <div className="mx-auto max-w-[520px]">
        <div className="mb-4 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="" className="mx-auto mb-2 h-11 w-auto" />
          <h1 className="text-[19px] font-extrabold">Persetujuan Desain</h1>
          <p className="text-[13px] text-[#9fb0c9]">{row.work_order_no} · {row.nama}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-2xl">
          <p className="mb-3 text-[13px] text-[#4a5568]">Mohon cek desain/mockup di bawah. Kalau sudah sesuai, klik <b>Setuju</b> agar kami lanjut produksi. Kalau ada yang perlu diubah, tulis di catatan lalu klik <b>Minta Revisi</b>.</p>
          {gallery.length > 0 ? (
            <div className="mb-3 space-y-2">
              {gallery.map((g, i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-[#e7eaf0] bg-[#f4f6f9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.url} alt={g.filename} className="max-h-[520px] w-full object-contain" />
                  {g.note ? (
                    <div className="border-t border-[#e7eaf0] bg-white px-3 py-2 text-[12px] text-[#2d3748]"><b>📝 Keterangan:</b> {g.note}</div>
                  ) : (
                    <div className="truncate px-3 py-1.5 text-[11px] text-[#8a97ab]">{g.filename}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-3 flex min-h-[220px] items-center justify-center overflow-hidden rounded-xl border border-[#e7eaf0] bg-[#f4f6f9]">
              {row.design_url
                ? (/* eslint-disable-next-line @next/next/no-img-element */ <img src={row.design_url} alt="Desain" className="max-h-[420px] w-full object-contain" />)
                : <span className="p-10 text-center text-[12px] text-[#8a97ab]">Desain belum diunggah. Tim kami akan mengirimkannya via WhatsApp.</span>}
            </div>
          )}
          {row.design_note && <div className="mb-3 rounded-lg bg-[#f4f6f9] px-3 py-2 text-[12.5px] text-[#2d3748]"><b>Catatan desain:</b> {row.design_note}</div>}

          <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Catatan / permintaan revisi (opsional)</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="mb-3 w-full rounded-[10px] border border-[#d7dce3] px-3 py-2.5 text-[14px] outline-none focus:border-[#2bb6a3]" placeholder="Mis. warna logo kurang terang, posisi nama digeser…" />
          {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
          <div className="flex gap-2">
            <button onClick={() => kirim("setuju")} disabled={busy} className="flex-1 rounded-xl bg-[#2bb6a3] py-3 text-[14px] font-extrabold text-[#06201c] disabled:opacity-60">✓ Setuju, Lanjut Produksi</button>
            <button onClick={() => kirim("revisi")} disabled={busy} className="rounded-xl border border-[#d7dce3] px-4 py-3 text-[13.5px] font-bold text-[#4a5568]">Minta Revisi</button>
          </div>
        </div>
      </div>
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
