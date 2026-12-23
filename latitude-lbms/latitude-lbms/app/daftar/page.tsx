"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const PRODUK = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi", "Lainnya"];
const BAHAN = ["Cotton Combed 24s", "Cotton Combed 30s", "American Drill", "Nagata Drill", "Japan Drill", "Lacoste/PE", "Lacoste CVC", "Fleece", "Baby Terry", "Taslan", "Drifit", "Belum tahu"];
const KIRIM = ["Ambil di tempat (Depok)", "Kirim via ekspedisi (JNE/J&T/dll)", "COD / antar (area tertentu)", "Belum tahu"];
const DEFAULT_WA = "6289638170918"; // cadangan bila fungsi kontak belum dijalankan

const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
function normWa(p: string) {
  let d = (p || "").replace(/[^\d]/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("620")) d = "62" + d.slice(3);
  if (!d.startsWith("62") && d.length >= 9) d = "62" + d;
  return d;
}

export default function DaftarCustomerPage() {
  const [nama, setNama] = useState("");
  const [instansi, setInstansi] = useState("");
  const [wa, setWa] = useState("");
  const [produk, setProduk] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [harga, setHarga] = useState("");
  const [bahan, setBahan] = useState("");
  const [kirim, setKirim] = useState("");
  const [desain, setDesain] = useState("");
  const [catatan, setCatatan] = useState("");

  const [adminWa, setAdminWa] = useState(DEFAULT_WA);
  const [company, setCompany] = useState("Latitude Project");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [waLink, setWaLink] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("get_public_contact");
        const row = Array.isArray(data) ? data[0] : null;
        if (row?.kontak) setAdminWa(normWa(row.kontak));
        if (row?.nama) setCompany(row.nama);
      } catch { /* pakai default */ }
    })();
  }, []);

  const qty = Number(jumlah) || 0;
  const price = Number(harga) || 0;
  const total = qty * price;

  function buildDetail() {
    const L: string[] = [];
    L.push(`Produk: ${produk || "-"}`);
    L.push(`Jumlah: ${qty || "-"} pcs`);
    if (price) L.push(`Harga/pcs: ${rupiah(price)}`);
    if (total) L.push(`Perkiraan total: ${rupiah(total)}`);
    L.push(`Jenis bahan: ${bahan || "-"}`);
    L.push(`Pengiriman: ${kirim || "-"}`);
    if (desain) L.push(`Info desain: ${desain}`);
    if (catatan) L.push(`Catatan: ${catatan}`);
    return L.join("\n");
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    if (!nama.trim()) return setErr("Nama wajib diisi.");
    if (!wa.trim()) return setErr("Nomor WhatsApp wajib diisi agar bisa kami hubungi.");
    if (!produk.trim()) return setErr("Produk wajib dipilih/diisi.");
    if (!qty) return setErr("Jumlah pesanan wajib diisi.");

    setBusy(true);
    const detail = buildDetail();
    const supabase = createClient();
    const { error } = await supabase.rpc("submit_customer_lead", {
      p_nama: nama, p_instansi: instansi, p_whatsapp: wa, p_produk: produk, p_lokasi: "", p_catatan: detail,
    });
    setBusy(false);
    if (error) { setErr("Gagal menyimpan: " + error.message); return; }

    // Pesan WhatsApp lengkap untuk admin
    const msg =
      `Halo admin *${company}* 👋\n\nSaya *${nama}*${instansi ? ` (${instansi})` : ""} mau pesan:\n\n` +
      detail +
      `\n\nNo. WA saya: ${wa}\n\n_Saya akan lampirkan file desain/mentahan di chat ini._ 🙏`;
    const link = `https://wa.me/${adminWa}?text=${encodeURIComponent(msg)}`;
    setWaLink(link);
    setDone(true);
    window.open(link, "_blank");
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-10">
        <div className="mx-auto max-w-[540px] rounded-2xl bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#e5f5ec] text-[26px]">✓</div>
          <h2 className="text-[18px] font-extrabold text-[#167a42]">Pesanan terkirim! 🙏</h2>
          <p className="mt-2 text-[13.5px] text-[#4a5568]">
            Data kamu sudah masuk ke sistem <b>{company}</b>. Lanjutkan ke WhatsApp admin untuk mengirim <b>file desain / mentahan</b> dan konfirmasi.
          </p>
          <a href={waLink} target="_blank" rel="noreferrer" className="mt-5 inline-block rounded-xl bg-[#25D366] px-6 py-3 text-[14px] font-extrabold text-white">💬 Buka WhatsApp Admin</a>
          <div className="mt-3">
            <button onClick={() => { setDone(false); setNama(""); setInstansi(""); setWa(""); setProduk(""); setJumlah(""); setHarga(""); setBahan(""); setKirim(""); setDesain(""); setCatatan(""); }} className="text-[12.5px] font-semibold text-[#4a5568] underline">Isi pesanan lain</button>
          </div>
          <p className="mt-4 text-[11px] text-[#8a97ab]">Kalau WhatsApp tidak otomatis terbuka, klik tombol hijau di atas.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-8">
      <div className="mx-auto max-w-[560px]">
        <div className="mb-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo-white.png" alt="Latitude" className="mx-auto mb-2 h-12 w-auto" />
          <h1 className="text-[20px] font-extrabold tracking-wide text-white">{company.toUpperCase()}</h1>
          <p className="text-[13px] text-[#9fb0c9]">Form Pemesanan — isi lengkap biar cepat kami proses</p>
        </div>

        <form onSubmit={submit} className="rounded-2xl bg-white p-6 shadow-2xl">
          <p className="mb-4 text-[13px] text-[#4a5568]">Kolom bertanda <span className="text-[#cf3b43]">*</span> wajib. Setelah kirim, kamu diarahkan ke WhatsApp admin untuk melampirkan file desain.</p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label="Nama Lengkap" req value={nama} onChange={setNama} placeholder="Nama / PIC" />
            <Field label="Nomor WhatsApp" req value={wa} onChange={setWa} placeholder="08xxxxxxxxxx" type="tel" />
          </div>
          <Field label="Instansi / Organisasi" value={instansi} onChange={setInstansi} placeholder="mis. UIN Jakarta, komunitas (opsional)" />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <DataField label="Produk" req value={produk} onChange={setProduk} list="p-list" options={PRODUK} placeholder="Pilih / ketik" />
            <Field label="Jumlah (pcs)" req value={jumlah} onChange={setJumlah} placeholder="mis. 100" type="number" />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label="Perkiraan harga / pcs (opsional)" value={harga} onChange={setHarga} placeholder="kosongkan kalau belum tahu" type="number" />
            <div className="mb-0 flex flex-col justify-end">
              <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Perkiraan total</label>
              <div className="rounded-[10px] border border-[#e2e6ec] bg-[#f4f6f9] px-3 py-2.5 text-[14px] font-bold text-[#1b2434]">{total ? rupiah(total) : "—"}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <DataField label="Jenis Bahan" value={bahan} onChange={setBahan} list="b-list" options={BAHAN} placeholder="Pilih / ketik" />
            <SelectField label="Metode Pengiriman" value={kirim} onChange={setKirim} options={KIRIM} />
          </div>

          <TextArea label="Informasi Desain" value={desain} onChange={setDesain} placeholder="Posisi logo (dada kiri/punggung), warna, nama/nomor punggung, teknik (sablon/bordir), dll." />
          <TextArea label="Catatan Tambahan" value={catatan} onChange={setCatatan} placeholder="Deadline, request khusus, dll. (opsional)" />

          {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#2bb6a3] py-3 text-[14.5px] font-extrabold text-[#06201c] disabled:opacity-60">
            {busy ? "Mengirim…" : "Kirim Pesanan ke Admin"}
          </button>
          <p className="mt-2 text-center text-[11px] text-[#8a97ab]">File desain/mentahan dikirim lewat WhatsApp setelah form ini.</p>
        </form>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-[10px] border border-[#d7dce3] bg-white px-3 py-2.5 text-[14px] text-[#1b2434] outline-none focus:border-[#2bb6a3]";

function Field({ label, value, onChange, placeholder, req, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; req?: boolean; type?: string }) {
  return (
    <div className="mb-3.5">
      <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">{label} {req && <span className="text-[#cf3b43]">*</span>}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" className={inputCls} />
    </div>
  );
}
function DataField({ label, value, onChange, placeholder, req, list, options }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; req?: boolean; list: string; options: string[] }) {
  return (
    <div className="mb-3.5">
      <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">{label} {req && <span className="text-[#cf3b43]">*</span>}</label>
      <input list={list} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" className={inputCls} />
      <datalist id={list}>{options.map((o) => <option key={o} value={o} />)}</datalist>
    </div>
  );
}
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div className="mb-3.5">
      <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="">— pilih —</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
function TextArea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="mb-3.5">
      <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder={placeholder} className={inputCls} />
    </div>
  );
}
