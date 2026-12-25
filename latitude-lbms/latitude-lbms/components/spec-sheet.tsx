"use client";

import { useEffect, useRef, useState } from "react";
import { addOrderDesign } from "@/app/(app)/orders/designs-actions";
import { createClient } from "@/lib/supabase/client";

type Img = { url: string; filename: string; note?: string | null };
type Item = { product: string; qty: number; material: string };
type BordirRow = { posisi: string; ukuran: string; keterangan: string; warna: string };
type Template = { id: string; nama: string; baseUrl: string | null; jahit: string[]; bordir: BordirRow[] };

export type SpecProps = {
  orderId: string;
  wo: string;
  tanggal: string;
  deadline: string | null;
  customerNama: string;
  customerInstansi: string;
  lokasi: string;
  images: Img[];
  items: Item[];
  templates: Template[];
};

const DEFAULT_JAHIT = [
  "Kerah model berdiri/standar sesuai contoh",
  "Saku luar kanan-kiri dengan rampel & penutup lidah warna utama",
  "Kancing dinas luar warna utama",
  "Pengikat/tali lengan",
  "Skoder bahu kanan-kiri warna variasi, kancing warna utama",
  "Jahit rampel punggung",
  "Potongan bawah lengkung",
  "Nama & jabatan di dada kiri",
];

export function SpecSheet(p: SpecProps) {
  const key = `spec:${p.orderId}`;
  const [loaded, setLoaded] = useState(false);
  const [backText, setBackText] = useState(p.customerInstansi || "");
  const [font, setFont] = useState("Montserrat");
  const [warnaUtama, setWarnaUtama] = useState("");
  const [warnaVariasi, setWarnaVariasi] = useState("");
  const [warnaBordir, setWarnaBordir] = useState("");
  const [jahit, setJahit] = useState<string[]>(DEFAULT_JAHIT);
  const [bordir, setBordir] = useState<BordirRow[]>([
    { posisi: "Lengan kiri", ukuran: "7 cm", keterangan: "Logo instansi", warna: "" },
    { posisi: "Lengan kanan", ukuran: "7 cm", keterangan: "Logo organisasi", warna: "" },
    { posisi: "Punggung", ukuran: "27 cm", keterangan: "Teks nama organisasi", warna: "" },
    { posisi: "Dada kiri", ukuran: "-", keterangan: "Nama & jabatan", warna: "" },
  ]);
  const [catatan, setCatatan] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const selTpl = p.templates.find((t) => t.id === templateId) || null;
  const baseUrl = selTpl?.baseUrl || null;

  function pilihTemplate(id: string) {
    setTemplateId(id);
    const t = p.templates.find((x) => x.id === id);
    if (t) {
      if (t.jahit.length) setJahit(t.jahit);
      if (t.bordir.length) setBordir(t.bordir.map((b) => ({ posisi: b.posisi || "", ukuran: b.ukuran || "", keterangan: b.keterangan || "", warna: b.warna || "" })));
    }
  }

  // Load dari localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.backText != null) setBackText(s.backText);
        if (s.font) setFont(s.font);
        if (s.warnaUtama != null) setWarnaUtama(s.warnaUtama);
        if (s.warnaVariasi != null) setWarnaVariasi(s.warnaVariasi);
        if (s.warnaBordir != null) setWarnaBordir(s.warnaBordir);
        if (Array.isArray(s.jahit)) setJahit(s.jahit);
        if (Array.isArray(s.bordir)) setBordir(s.bordir);
        if (s.catatan != null) setCatatan(s.catatan);
        if (s.templateId != null) setTemplateId(s.templateId);
      }
    } catch { /* ignore */ }
    setLoaded(true);
  }, [key]);

  // Simpan ke localStorage
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(key, JSON.stringify({ backText, font, warnaUtama, warnaVariasi, warnaBordir, jahit, bordir, catatan, templateId })); } catch { /* ignore */ }
  }, [loaded, key, backText, font, warnaUtama, warnaVariasi, warnaBordir, jahit, bordir, catatan, templateId]);

  function setJahitAt(i: number, v: string) { setJahit((a) => a.map((x, j) => (j === i ? v : x))); }
  function setBordirAt(i: number, field: keyof BordirRow, v: string) { setBordir((a) => a.map((r, j) => (j === i ? { ...r, [field]: v } : r))); }

  async function simpanKeOrder() {
    const win = window as any;
    if (!win.html2canvas) {
      await new Promise<void>((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
        s.onload = () => res(); s.onerror = () => rej(new Error("gagal memuat pustaka"));
        document.body.appendChild(s);
      }).catch(() => { setSaveMsg("Gagal memuat pustaka render. Coba lagi atau pakai Cetak PDF."); });
    }
    if (!win.html2canvas || !sheetRef.current) return;
    setBusy(true); setSaveMsg(null);
    try {
      const canvas = await win.html2canvas(sheetRef.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
      const blob: Blob = await new Promise((res) => canvas.toBlob((b: Blob) => res(b), "image/png", 0.95));
      const supabase = createClient();
      const path = `${p.orderId}/${Date.now()}-lembar-spesifikasi.png`;
      const { error: upErr } = await supabase.storage.from("designs").upload(path, blob, { cacheControl: "3600", upsert: false, contentType: "image/png" });
      if (upErr) { setSaveMsg("Gagal upload: " + upErr.message); setBusy(false); return; }
      const res = await addOrderDesign(p.orderId, path, "Lembar Spesifikasi.png");
      if ((res as any)?.error) { setSaveMsg("Gagal menyimpan: " + (res as any).error); setBusy(false); return; }
      setSaveMsg("✓ Tersimpan ke desain order & masuk ke halaman approval.");
    } catch (e: any) {
      setSaveMsg("Gagal: " + (e?.message || "tidak diketahui"));
    }
    setBusy(false);
  }

  const inputCls = "spec-input w-full rounded border border-[#dfe3ea] bg-white px-2 py-1 text-[12.5px] outline-none focus:border-[#2bb6a3]";

  return (
    <div>
      {/* Toolbar (tidak ikut dicetak) */}
      <div className="no-print mb-4 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[12px] font-bold text-ink-2">Jenis produk / template:</label>
          <select value={templateId} onChange={(e) => pilihTemplate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[13px] outline-none">
            <option value="">— Tanpa template (manual) —</option>
            {p.templates.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
          </select>
          {p.templates.length === 0 && <a href="/spec-templates" className="text-[12px] font-semibold text-[#2bb6a3]">+ Buat template dulu</a>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => window.print()} className="rounded-lg bg-[#0e1726] px-4 py-2 text-[13px] font-bold text-white">🖨️ Cetak / Simpan PDF</button>
          <button onClick={simpanKeOrder} disabled={busy} className="rounded-lg bg-[#2bb6a3] px-4 py-2 text-[13px] font-bold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "💾 Simpan ke Desain Order"}</button>
          <span className="text-[12px] text-ink-3">Kolom bisa diedit — tersimpan otomatis di browser ini.</span>
          {saveMsg && <span className="text-[12px] font-semibold text-[#167a42]">{saveMsg}</span>}
        </div>
      </div>

      {/* Lembar spesifikasi (print-area) */}
      <div ref={sheetRef} className="print-area mx-auto max-w-[820px] bg-white text-[#1a2230]" style={{ fontFamily: "Arial, sans-serif" }}>
        {/* Header */}
        <div className="flex items-center justify-between gap-4 rounded-t-xl bg-[#0e1726] px-6 py-4 text-white">
          <div>
            <div className="text-[18px] font-extrabold tracking-wide">LEMBAR SPESIFIKASI PRODUKSI</div>
            <div className="text-[12px] text-[#9fb0c9]">Latitude Project · Konveksi</div>
          </div>
          <div className="text-right text-[12px]">
            <div className="font-bold text-[#2bb6a3]">{p.wo}</div>
            <div>{p.customerInstansi || p.customerNama}</div>
            <div className="text-[#9fb0c9]">Tgl {p.tanggal}{p.deadline ? ` · Deadline ${p.deadline}` : ""}</div>
          </div>
        </div>

        <div className="rounded-b-xl border border-t-0 border-[#e7eaf0] p-6">
          {/* Info customer */}
          <div className="mb-5 grid grid-cols-2 gap-3 text-[12.5px]">
            <div><span className="text-ink-3">PIC:</span> <b>{p.customerNama || "-"}</b></div>
            <div><span className="text-ink-3">Instansi:</span> <b>{p.customerInstansi || "-"}</b></div>
            <div><span className="text-ink-3">Lokasi:</span> {p.lokasi || "-"}</div>
            <div><span className="text-ink-3">Produk:</span> {p.items.map((it) => `${it.product} (${it.qty})`).join(", ") || "-"}</div>
          </div>

          {/* Visual / referensi desain */}
          <SectionTitle>Referensi Desain / Mockup</SectionTitle>
          {p.images.length > 0 ? (
            <div className="mb-5 grid grid-cols-2 gap-3">
              {p.images.map((im, i) => (
                <div key={i} className="overflow-hidden rounded-lg border border-[#e7eaf0] bg-[#f7f8fa]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.url} alt={im.filename} crossOrigin="anonymous" className="max-h-[320px] w-full object-contain" />
                  {im.note && <div className="border-t border-[#e7eaf0] bg-white px-2 py-1.5 text-[11px] text-[#2d3748]"><b>Ket:</b> {im.note}</div>}
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-5 rounded-lg border border-dashed border-[#d7dce3] p-6 text-center text-[12px] text-ink-3">Belum ada gambar desain/mockup diupload di order ini.</div>
          )}

          {/* Konsep Jahit */}
          <SectionTitle>Konsep Jahit</SectionTitle>
          {baseUrl && (
            <div className="mb-3 overflow-hidden rounded-lg border border-[#e7eaf0] bg-[#f7f8fa]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={baseUrl} alt="Base desain" crossOrigin="anonymous" className="mx-auto max-h-[460px] w-full object-contain" />
            </div>
          )}
          <div className="mb-5 space-y-1.5">
            {jahit.map((v, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-[#2bb6a3]">●</span>
                <input value={v} onChange={(e) => setJahitAt(i, e.target.value)} className={inputCls} />
                <button onClick={() => setJahit((a) => a.filter((_, j) => j !== i))} className="no-print text-[16px] text-[#c0392b]" title="Hapus">×</button>
              </div>
            ))}
            <button onClick={() => setJahit((a) => [...a, "Keterangan baru…"])} className="no-print mt-1 text-[12px] font-semibold text-[#2bb6a3]">+ Tambah baris</button>
          </div>

          {/* Konsep Bordir */}
          <SectionTitle>Konsep Bordir</SectionTitle>
          <table className="mb-3 w-full border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#f2f4f7] text-left text-[11px] uppercase text-ink-3">
                <th className="border border-[#e7eaf0] px-2 py-1.5">Posisi</th>
                <th className="border border-[#e7eaf0] px-2 py-1.5">Ukuran</th>
                <th className="border border-[#e7eaf0] px-2 py-1.5">Keterangan (logo/teks)</th>
                <th className="border border-[#e7eaf0] px-2 py-1.5">Warna</th>
                <th className="no-print border border-[#e7eaf0] px-2 py-1.5"></th>
              </tr>
            </thead>
            <tbody>
              {bordir.map((r, i) => (
                <tr key={i}>
                  <td className="border border-[#e7eaf0] p-0"><input value={r.posisi} onChange={(e) => setBordirAt(i, "posisi", e.target.value)} className="spec-input w-full border-0 px-2 py-1.5 outline-none" /></td>
                  <td className="border border-[#e7eaf0] p-0"><input value={r.ukuran} onChange={(e) => setBordirAt(i, "ukuran", e.target.value)} className="spec-input w-full border-0 px-2 py-1.5 outline-none" /></td>
                  <td className="border border-[#e7eaf0] p-0"><input value={r.keterangan} onChange={(e) => setBordirAt(i, "keterangan", e.target.value)} className="spec-input w-full border-0 px-2 py-1.5 outline-none" /></td>
                  <td className="border border-[#e7eaf0] p-0"><input value={r.warna} onChange={(e) => setBordirAt(i, "warna", e.target.value)} placeholder="mis. 632DB" className="spec-input w-full border-0 px-2 py-1.5 outline-none" /></td>
                  <td className="no-print border border-[#e7eaf0] text-center"><button onClick={() => setBordir((a) => a.filter((_, j) => j !== i))} className="text-[16px] text-[#c0392b]">×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={() => setBordir((a) => [...a, { posisi: "", ukuran: "", keterangan: "", warna: "" }])} className="no-print mb-4 text-[12px] font-semibold text-[#2bb6a3]">+ Tambah baris bordir</button>

          <div className="mb-5 grid grid-cols-2 gap-3 text-[12.5px]">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-ink-3">Teks bordir punggung</label>
              <textarea value={backText} onChange={(e) => setBackText(e.target.value)} rows={3} className={inputCls} />
            </div>
            <div className="space-y-2">
              <div><label className="mb-1 block text-[11px] font-bold uppercase text-ink-3">Font bordir</label><input value={font} onChange={(e) => setFont(e.target.value)} className={inputCls} /></div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="mb-1 block text-[10px] font-bold uppercase text-ink-3">Warna utama</label><input value={warnaUtama} onChange={(e) => setWarnaUtama(e.target.value)} placeholder="kode" className={inputCls} /></div>
                <div><label className="mb-1 block text-[10px] font-bold uppercase text-ink-3">Warna variasi</label><input value={warnaVariasi} onChange={(e) => setWarnaVariasi(e.target.value)} placeholder="kode" className={inputCls} /></div>
                <div><label className="mb-1 block text-[10px] font-bold uppercase text-ink-3">Warna bordir</label><input value={warnaBordir} onChange={(e) => setWarnaBordir(e.target.value)} placeholder="kode" className={inputCls} /></div>
              </div>
            </div>
          </div>

          {/* Catatan */}
          <SectionTitle>Catatan Tambahan</SectionTitle>
          <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={2} placeholder="Catatan khusus produksi…" className={inputCls + " mb-4"} />

          <div className="mt-6 flex items-center justify-between border-t border-[#e7eaf0] pt-3 text-[11px] text-ink-3">
            <span>Latitude Project · @latitudeprjct · latitudeapparelidn@gmail.com</span>
            <span>{p.wo}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 flex items-center gap-2"><span className="h-3 w-1 rounded bg-[#2bb6a3]" /><h3 className="text-[14px] font-extrabold">{children}</h3></div>;
}
