"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const PRODUK = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi", "Lainnya"];
const BAHAN = ["Cotton Combed 24s", "Cotton Combed 30s", "American Drill", "Nagata Drill", "Japan Drill", "Lacoste/PE", "Lacoste CVC", "Fleece", "Baby Terry", "Taslan", "Drifit", "Belum tahu"];
const KIRIM = ["Ambil di tempat (Depok)", "Kirim via ekspedisi (JNE/J&T/dll)", "COD / antar (area tertentu)", "Belum tahu"];
const SUMBER = ["Instagram", "TikTok", "WhatsApp / Broadcast", "Teman / rekomendasi", "Google / pencarian", "Kampus / organisasi", "Pernah pesan sebelumnya", "Lainnya"];
const BUCKET = "designs";
const ACCEPT = "image/*,.pdf,.ai,.cdr,.eps,.svg,.psd,.zip,.rar,.xlsx,.xls,.csv";

// Template Excel data ukuran/nama — dibuat di sisi browser (tanpa server).
async function unduhTemplate(jenis: "jersey" | "nonjersey") {
  const XLSX = await import("xlsx");
  const isJ = jenis === "jersey";
  const header = isJ ? ["No", "Nama Punggung", "No Punggung", "Ukuran", "Catatan"] : ["No", "Nama Patch", "Ukuran", "Catatan"];
  const contoh = isJ ? [1, "Zhafran", 10, "L", "lengan panjang"] : [1, "Zhafran", "XL", "-"];
  const ws = XLSX.utils.aoa_to_sheet([header, contoh]);
  ws["!cols"] = header.map(() => ({ wch: 16 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, isJ ? "Jersey" : "Non-Jersey");
  XLSX.writeFile(wb, `Template Ukuran ${isJ ? "Jersey" : "Non-Jersey"} - Latitude.xlsx`);
}

const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
function safeName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-60);
}

export default function DaftarCustomerPage() {
  const [nama, setNama] = useState("");
  const [instansi, setInstansi] = useState("");
  const [wa, setWa] = useState("");
  const [sumber, setSumber] = useState("");
  const [produk, setProduk] = useState("");
  useEffect(() => {
    try { const p = new URLSearchParams(window.location.search).get("produk"); if (p) setProduk(p); } catch { /* ignore */ }
  }, []);
  const [jumlah, setJumlah] = useState("");
  const [harga, setHarga] = useState("");
  const [bahan, setBahan] = useState("");
  const [kirim, setKirim] = useState("");
  const [desain, setDesain] = useState("");
  const [catatan, setCatatan] = useState("");
  const [marketing, setMarketing] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [company, setCompany] = useState("Latitude Project");
  const [busy, setBusy] = useState(false);
  const [stepMsg, setStepMsg] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [resultWo, setResultWo] = useState("");
  const [uploadedCount, setUploadedCount] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("get_public_contact");
        const row = Array.isArray(data) ? data[0] : null;
        if (row?.nama) setCompany(row.nama);
      } catch { /* pakai default */ }
    })();
  }, []);

  const qty = Number(jumlah) || 0;
  const price = Number(harga) || 0;
  const total = qty * price;

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    setFiles((prev) => {
      const map = new Map(prev.map((f) => [f.name + f.size, f]));
      for (const f of picked) map.set(f.name + f.size, f);
      return Array.from(map.values());
    });
  }
  function removeFile(key: string) {
    setFiles((prev) => prev.filter((f) => f.name + f.size !== key));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    if (!nama.trim()) return setErr("Nama wajib diisi.");
    if (!wa.trim()) return setErr("Nomor WhatsApp wajib diisi agar bisa kami hubungi.");
    if (!produk.trim()) return setErr("Produk wajib dipilih/diisi.");
    if (!qty) return setErr("Jumlah pesanan wajib diisi.");

    setBusy(true);
    setStepMsg("Menyimpan pesanan…");
    const supabase = createClient();

    // 1) Buat Customer + Sales Order sekaligus (langsung masuk sistem)
    const base = {
      p_nama: nama, p_instansi: instansi, p_whatsapp: wa, p_sumber: sumber,
      p_produk: produk, p_qty: qty, p_harga: price,
      p_bahan: bahan, p_kirim: kirim, p_desain: desain,
    };
    const mkt = marketing.trim();
    // Versi baru: marketing masuk kolom admin_marketing (migration 0029).
    let { data, error } = await supabase.rpc("submit_public_order", {
      ...base, p_catatan: catatan.trim(), p_marketing: mkt || null,
    });
    // Fallback aman bila migration 0029 belum dijalankan (param p_marketing belum dikenal):
    if (error && /p_marketing|function|schema cache|does not exist|argument/i.test(error.message || "")) {
      ({ data, error } = await supabase.rpc("submit_public_order", {
        ...base,
        p_catatan: [mkt ? `Admin/Marketing: ${mkt}` : "", catatan.trim()].filter(Boolean).join("\n"),
      }));
    }
    const row = Array.isArray(data) ? data[0] : data;
    const orderId: string | undefined = row?.order_id;
    const wo: string = row?.wo ?? "";
    if (error || !orderId) {
      setBusy(false);
      setStepMsg("");
      setErr("Gagal menyimpan: " + (error?.message ?? "pesanan tidak terbuat"));
      return;
    }

    // 2) Upload file mentahan ke folder order ini (bucket designs/<orderId>/)
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setStepMsg(`Mengunggah file ${i + 1}/${files.length}…`);
      const path = `${orderId}/${Date.now()}-${i}-${safeName(f.name)}`;
      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, f, { cacheControl: "3600", upsert: false, contentType: f.type || "application/octet-stream" });
      if (upErr) continue;
      const { error: recErr } = await supabase.rpc("record_order_design", {
        p_order_id: orderId, p_path: path, p_filename: f.name,
      });
      if (!recErr) ok++;
    }

    setUploadedCount(ok);
    setResultWo(wo);
    setBusy(false);
    setStepMsg("");
    setDone(true);
  }

  function resetForm() {
    setDone(false);
    setNama(""); setInstansi(""); setWa(""); setSumber("");
    setProduk(""); setJumlah(""); setHarga(""); setBahan(""); setKirim("");
    setDesain(""); setCatatan(""); setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#13213a] to-[#0b111c] px-5 py-10">
        <div className="mx-auto max-w-[540px] rounded-2xl bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#e5f5ec] text-[26px]">✓</div>
          <h2 className="text-[18px] font-extrabold text-[#167a42]">Pesanan diterima! 🙏</h2>
          <p className="mt-2 text-[13.5px] text-[#4a5568]">
            Data &amp; pesanan kamu <b>sudah masuk ke sistem {company}</b>.
            {resultWo && <> Nomor pesanan: <b>{resultWo}</b>.</>}
          </p>
          <div className="mt-3 rounded-xl bg-[#f4f6f9] px-4 py-3 text-[13px] text-[#2d3748]">
            {uploadedCount > 0
              ? <>✅ <b>{uploadedCount} file mentahan</b> berhasil diunggah &amp; tersimpan di folder pesanan kamu.</>
              : <>Belum ada file desain yang diunggah. Kamu bisa isi form lagi atau kirimkan file saat tim kami menghubungi.</>}
          </div>
          <p className="mt-3 text-[12.5px] text-[#4a5568]">Tim <b>{company}</b> akan menghubungi kamu via WhatsApp untuk konfirmasi &amp; proses selanjutnya.</p>
          <div className="mt-5">
            <button onClick={resetForm} className="rounded-xl bg-[#2bb6a3] px-6 py-3 text-[14px] font-extrabold text-[#06201c]">Isi pesanan lain</button>
          </div>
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
          <p className="mb-4 text-[13px] text-[#4a5568]">Kolom bertanda <span className="text-[#cf3b43]">*</span> wajib. Data langsung masuk ke sistem kami — kamu bisa sekalian unggah file logo/desain di bawah.</p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label="Nama Lengkap" req value={nama} onChange={setNama} placeholder="Nama / PIC" />
            <Field label="Nomor WhatsApp" req value={wa} onChange={setWa} placeholder="08xxxxxxxxxx" type="tel" />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label="Instansi / Organisasi" value={instansi} onChange={setInstansi} placeholder="mis. UIN Jakarta, komunitas (opsional)" />
            <SelectField label="Tahu Latitude dari mana?" value={sumber} onChange={setSumber} options={SUMBER} />
          </div>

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

          <Field label="Project dari siapa? (sales / marketing)" value={marketing} onChange={setMarketing} placeholder="Nama sales/marketing yang menghubungimu (opsional)" />

          {/* Template Excel data ukuran & nama */}
          <div className="mb-3.5">
            <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Data Ukuran &amp; Nama (template Excel)</label>
            <div className="rounded-xl border border-[#e2e6ec] bg-[#f8fafc] p-3">
              <p className="mb-2 text-[12px] text-[#4a5568]">Unduh template sesuai produkmu, isi data ukuran/nama tiap orang, lalu unggah kembali di bagian upload di bawah.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => unduhTemplate("jersey")} className="rounded-lg bg-[#13213a] px-3 py-2 text-[12px] font-bold text-white">⬇ Template Jersey (ada No Punggung)</button>
                <button type="button" onClick={() => unduhTemplate("nonjersey")} className="rounded-lg bg-[#13213a] px-3 py-2 text-[12px] font-bold text-white">⬇ Template Non-Jersey (Nama Patch)</button>
              </div>
              <p className="mt-2 text-[11px] text-[#8a97ab]">Jersey: No · Nama Punggung · No Punggung · Ukuran · Catatan. Non-Jersey: No · Nama Patch · Ukuran · Catatan.</p>
            </div>
          </div>

          {/* Upload mentahan logo & desain */}
          <div className="mb-3.5">
            <label className="mb-1 block text-[12.5px] font-bold text-[#2d3748]">Upload Mentahan Logo / Desain (opsional)</label>
            <div className="rounded-xl border border-dashed border-[#c6cdd8] bg-[#f8fafc] p-3">
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={ACCEPT}
                onChange={onPickFiles}
                className="block w-full cursor-pointer text-[12px] text-[#4a5568] file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#13213a] file:px-3 file:py-1.5 file:text-[12px] file:font-bold file:text-white"
              />
              <p className="mt-1.5 text-[11px] text-[#8a97ab]">Boleh pilih beberapa file. Format: JPG, PNG, PDF, AI, CDR, EPS, SVG, PSD, ZIP, RAR. Disarankan maks ±25MB/file.</p>
              {files.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {files.map((f) => (
                    <li key={f.name + f.size} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11.5px]">
                      <span className="truncate pr-2 text-[#2d3748]" title={f.name}>📎 {f.name} <span className="text-[#8a97ab]">({(f.size / 1024 / 1024).toFixed(1)}MB)</span></span>
                      <button type="button" onClick={() => removeFile(f.name + f.size)} className="shrink-0 text-[#a5292f] hover:underline">hapus</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#2bb6a3] py-3 text-[14.5px] font-extrabold text-[#06201c] disabled:opacity-60">
            {busy ? (stepMsg || "Mengirim…") : "Kirim Pesanan"}
          </button>
          <p className="mt-2 text-center text-[11px] text-[#8a97ab]">Data &amp; file langsung tersimpan di sistem. Tim kami akan menghubungi via WhatsApp.</p>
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
