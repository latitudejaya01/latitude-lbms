"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function FeedbackPage() {
  const [nama, setNama] = useState("");
  const [instansi, setInstansi] = useState("");
  const [rating, setRating] = useState(5);
  const [pesan, setPesan] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nama.trim()) return setErr("Nama wajib diisi.");
    setErr(null); setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("submit_testimonial", {
      p_nama: nama, p_instansi: instansi, p_rating: rating, p_pesan: pesan, p_order: "",
    });
    setBusy(false);
    if (error) { setErr("Gagal mengirim: " + error.message); return; }
    setDone(true);
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5">
        <div className="max-w-[460px] rounded-2xl bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#e5f5ec] text-[26px]">★</div>
          <h2 className="text-[18px] font-extrabold text-[#167a42]">Terima kasih! 🙏</h2>
          <p className="mt-2 text-[13.5px] text-[#4a5568]">Masukanmu sangat berarti buat kami. Testimoni akan kami tampilkan setelah ditinjau.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-10">
      <div className="mx-auto max-w-[480px]">
        <div className="mb-5 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="Latitude" className="mx-auto mb-2 h-11 w-auto" />
          <h1 className="text-[19px] font-extrabold">Beri Penilaian</h1>
          <p className="text-[13px] text-[#9fb0c9]">Bagaimana pengalamanmu memesan di Latitude?</p>
        </div>
        <form onSubmit={submit} className="rounded-2xl bg-white p-6 shadow-2xl">
          <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Nama <span className="text-[#cf3b43]">*</span></label>
          <input value={nama} onChange={(e) => setNama(e.target.value)} className="mb-3 w-full rounded-[10px] border border-[#d7dce3] px-3 py-2.5 text-[14px] outline-none focus:border-[#2bb6a3]" placeholder="Nama kamu" />
          <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Instansi / Komunitas</label>
          <input value={instansi} onChange={(e) => setInstansi(e.target.value)} className="mb-3 w-full rounded-[10px] border border-[#d7dce3] px-3 py-2.5 text-[14px] outline-none focus:border-[#2bb6a3]" placeholder="Opsional" />
          <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Rating</label>
          <div className="mb-3 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setRating(n)} className="text-[30px] leading-none" style={{ color: n <= rating ? "#f0b43c" : "#dde3ec" }}>★</button>
            ))}
          </div>
          <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Pesan / Ulasan</label>
          <textarea value={pesan} onChange={(e) => setPesan(e.target.value)} rows={4} className="mb-3 w-full rounded-[10px] border border-[#d7dce3] px-3 py-2.5 text-[14px] outline-none focus:border-[#2bb6a3]" placeholder="Ceritakan pengalamanmu…" />
          {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
          <button disabled={busy} className="w-full rounded-xl bg-[#2bb6a3] py-3 text-[14.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Mengirim…" : "Kirim Penilaian"}</button>
        </form>
      </div>
    </div>
  );
}
