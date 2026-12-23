"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const PRODUK = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi", "Lainnya"];

export default function DaftarCustomerPage() {
  const [nama, setNama] = useState("");
  const [instansi, setInstansi] = useState("");
  const [wa, setWa] = useState("");
  const [produk, setProduk] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    if (!nama.trim()) { setErr("Nama wajib diisi."); return; }
    if (!wa.trim()) { setErr("Nomor WhatsApp wajib diisi agar bisa kami hubungi."); return; }
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("submit_customer_lead", {
      p_nama: nama, p_instansi: instansi, p_whatsapp: wa, p_produk: produk, p_lokasi: lokasi, p_catatan: catatan,
    });
    setBusy(false);
    if (error) setErr("Gagal mengirim: " + error.message);
    else setDone(true);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-8">
      <div className="mx-auto max-w-[540px]">
        <div className="mb-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="Latitude" className="mx-auto mb-2 h-12 w-auto" />
          <h1 className="text-[20px] font-extrabold tracking-wide text-white">LATITUDE PROJECT</h1>
          <p className="text-[13px] text-[#9fb0c9]">Konveksi & Apparel — Form Pemesanan / Penawaran</p>
        </div>

        {done ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#e5f5ec] text-[26px]">✓</div>
            <h2 className="text-[18px] font-extrabold text-[#167a42]">Terkirim! Terima kasih 🙏</h2>
            <p className="mt-2 text-[13.5px] text-[#4a5568]">Data kamu sudah kami terima. Tim <b>Latitude Project</b> akan segera menghubungi via WhatsApp untuk penawaran & detail pesanan.</p>
            <button onClick={() => { setDone(false); setNama(""); setInstansi(""); setWa(""); setProduk(""); setLokasi(""); setCatatan(""); }} className="mt-5 rounded-xl bg-[#0e1726] px-5 py-2.5 text-[13px] font-bold text-white">Isi lagi</button>
          </div>
        ) : (
          <form onSubmit={submit} className="rounded-2xl bg-white p-6 shadow-2xl">
            <p className="mb-4 text-[13px] text-[#4a5568]">Isi data di bawah ini, tim kami akan menghubungi kamu untuk penawaran. Kolom bertanda <span className="text-[#cf3b43]">*</span> wajib.</p>

            <Field label="Nama Lengkap" req value={nama} onChange={setNama} placeholder="Nama kamu / PIC" />
            <Field label="Instansi / Organisasi" value={instansi} onChange={setInstansi} placeholder="mis. UIN Jakarta, Komunitas, Perusahaan (opsional)" />
            <Field label="Nomor WhatsApp" req value={wa} onChange={setWa} placeholder="08xxxxxxxxxx" type="tel" />

            <div className="mb-3.5">
              <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Produk yang Diminati</label>
              <input list="produk-list" value={produk} onChange={(e) => setProduk(e.target.value)} placeholder="Pilih atau ketik" autoComplete="off"
                className="w-full rounded-[10px] border border-[#d7dce3] bg-white px-3 py-2.5 text-[14px] text-[#1b2434] outline-none focus:border-[#2bb6a3]" />
              <datalist id="produk-list">{PRODUK.map((p) => <option key={p} value={p} />)}</datalist>
            </div>

            <Field label="Lokasi / Kota" value={lokasi} onChange={setLokasi} placeholder="mis. Depok (opsional)" />

            <div className="mb-3.5">
              <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Kebutuhan / Catatan</label>
              <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={3} placeholder="mis. 100 pcs PDH, bahan American drill, deadline 2 minggu"
                className="w-full rounded-[10px] border border-[#d7dce3] bg-white px-3 py-2.5 text-[14px] text-[#1b2434] outline-none focus:border-[#2bb6a3]" />
            </div>

            {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

            <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#2bb6a3] py-3 text-[14.5px] font-extrabold text-[#06201c] disabled:opacity-60">
              {busy ? "Mengirim…" : "Kirim Permintaan"}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-[11px] text-[#6c7c96]">Data kamu aman & hanya digunakan untuk keperluan pemesanan.</p>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, req, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; req?: boolean; type?: string }) {
  return (
    <div className="mb-3.5">
      <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">{label} {req && <span className="text-[#cf3b43]">*</span>}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off"
        className="w-full rounded-[10px] border border-[#d7dce3] bg-white px-3 py-2.5 text-[14px] text-[#1b2434] outline-none focus:border-[#2bb6a3]" />
    </div>
  );
}
