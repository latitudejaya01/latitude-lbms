"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type Tpl = {
  id: string;
  nama: string;
  baseUrl: string | null;
  base_path: string | null;
  jahit: string[];
  bordir: { posisi: string; ukuran: string; keterangan: string; warna: string }[];
};

function safeName(n: string) { return n.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60); }

const DEFAULT_JAHIT = `Kerah model berdiri/standar sesuai contoh
Saku luar kanan-kiri dengan rampel & penutup lidah warna utama
Kancing dinas luar warna utama
Pengikat/tali lengan
Skoder bahu kanan-kiri warna variasi, kancing warna utama
Jahit rampel punggung
Potongan bawah lengkung
Nama & jabatan di dada kiri`;

const DEFAULT_BORDIR = `Lengan kiri | 7 cm | Logo instansi |
Lengan kanan | 7 cm | Logo organisasi |
Punggung | 27 cm | Teks nama organisasi |
Dada kiri | - | Nama & jabatan |`;

function parseBordir(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [posisi = "", ukuran = "", keterangan = "", warna = ""] = l.split("|").map((s) => s.trim());
    return { posisi, ukuran, keterangan, warna };
  });
}

export function TemplateManager({ templates }: { templates: Tpl[] }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [jahit, setJahit] = useState(DEFAULT_JAHIT);
  const [bordir, setBordir] = useState(DEFAULT_BORDIR);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function simpan() {
    if (!nama.trim()) { setErr("Isi dulu nama jenis produk."); return; }
    setErr(null); setBusy(true);
    try {
      const supabase = createClient();
      let base_path: string | null = null;
      if (file) {
        const path = `templates/${Date.now()}-${safeName(file.name)}`;
        const { error: upErr } = await supabase.storage.from("designs").upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type || "image/png" });
        if (upErr) { setErr("Gagal upload gambar: " + upErr.message); setBusy(false); return; }
        base_path = path;
      }
      const { error } = await supabase.from("design_templates").insert({
        nama: nama.trim(),
        base_path,
        jahit: jahit.split("\n").map((s) => s.trim()).filter(Boolean),
        bordir: parseBordir(bordir),
      });
      if (error) { setErr("Gagal simpan: " + error.message); setBusy(false); return; }
      setNama(""); setFile(null); setJahit(DEFAULT_JAHIT); setBordir(DEFAULT_BORDIR);
      router.refresh();
    } catch (e: any) { setErr("Gagal: " + (e?.message || "tidak diketahui")); }
    setBusy(false);
  }

  async function hapus(t: Tpl) {
    if (!confirm(`Hapus template "${t.nama}"?`)) return;
    const supabase = createClient();
    if (t.base_path) await supabase.storage.from("designs").remove([t.base_path]).catch(() => {});
    await supabase.from("design_templates").delete().eq("id", t.id);
    router.refresh();
  }

  const cls = "w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[13px] outline-none focus:border-[#2bb6a3]";

  return (
    <div className="space-y-5">
      {/* Daftar */}
      <div>
        <h2 className="mb-2 text-[16px] font-extrabold">Template Tersimpan ({templates.length})</h2>
        {templates.length === 0 ? (
          <div className="card text-[13px] text-ink-3">Belum ada template. Buat di bawah.</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {templates.map((t) => (
              <div key={t.id} className="card flex gap-3">
                <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-2)]">
                  {t.baseUrl
                    ? (/* eslint-disable-next-line @next/next/no-img-element */ <img src={t.baseUrl} alt="" className="h-full w-full object-contain" />)
                    : <div className="flex h-full items-center justify-center text-[10px] text-ink-3">tanpa gambar</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <b className="text-[14px]">{t.nama}</b>
                    <button onClick={() => hapus(t)} className="text-[12px] font-semibold text-[#c0392b]">Hapus</button>
                  </div>
                  <div className="mt-1 text-[11.5px] text-ink-3">{t.jahit.length} baris jahit · {t.bordir.length} baris bordir</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Form buat */}
      <div className="card">
        <h2 className="mb-3 text-[15px] font-extrabold">+ Buat Template Baru</h2>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Nama jenis produk</label>
            <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. PDH Lengan Panjang" className={cls} />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Gambar line-art / base (PNG/JPG)</label>
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-[12px]" />
            <p className="mt-1 text-[11px] text-ink-3">Upload gambar teknik produkmu (boleh yang sudah ada panah & keterangannya). Dipakai sebagai acuan di tiap order.</p>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Default Konsep Jahit (1 baris = 1 poin)</label>
            <textarea value={jahit} onChange={(e) => setJahit(e.target.value)} rows={6} className={cls} />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Default Konsep Bordir (format: posisi | ukuran | keterangan | warna)</label>
            <textarea value={bordir} onChange={(e) => setBordir(e.target.value)} rows={5} className={cls} />
          </div>
          {err && <div className="rounded-lg bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
          <button onClick={simpan} disabled={busy} className="rounded-lg bg-[#2bb6a3] px-5 py-2.5 text-[14px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan Template"}</button>
        </div>
      </div>
    </div>
  );
}
