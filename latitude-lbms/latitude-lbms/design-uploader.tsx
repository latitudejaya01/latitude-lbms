"use client";

import { useRef, useState, useTransition } from "react";
import { saveDesign } from "@/app/(app)/orders/actions";

// Perkecil gambar di browser lalu jadikan data URL (base64) agar hemat & tanpa setup Storage.
function resizeImage(file: File, maxW: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Gagal memuat gambar"));
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas tidak didukung"));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function DesignUploader({
  orderId,
  initialUrl,
  initialVersion,
  initialNote,
  initialSpec,
  canManage,
}: {
  orderId: string;
  initialUrl: string | null;
  initialVersion: string | null;
  initialNote: string | null;
  initialSpec: string | null;
  canManage: boolean;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [version, setVersion] = useState(initialVersion ?? "");
  const [note, setNote] = useState(initialNote ?? "");
  const [spec, setSpec] = useState(initialSpec ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMsg("File harus berupa gambar (JPG/PNG).");
      return;
    }
    try {
      setMsg("Memproses gambar…");
      const dataUrl = await resizeImage(file, 1100, 0.82);
      setUrl(dataUrl);
      setMsg('Gambar siap. Klik "Simpan Desain" untuk menyimpan.');
    } catch {
      setMsg("Gagal memproses gambar. Coba file lain.");
    }
  }

  function onSave() {
    start(async () => {
      const res = await saveDesign(orderId, {
        design_url: url,
        design_version: version,
        design_note: note,
        spec_note: spec,
      });
      setMsg(res?.error ? "Gagal menyimpan: " + res.error : "Tersimpan ✓");
    });
  }

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Desain / Mockup &amp; Spesifikasi WO</h3>
        <span className="text-[11px] text-ink-3">Tampil di Work Order saat dicetak</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Gambar */}
        <div>
          <label className="mb-1 block text-[12px] font-bold text-ink-2">Gambar desain / mockup final</label>
          <div className="flex min-h-[180px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--subtle)]">
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="Desain" className="max-h-[320px] w-full object-contain" />
            ) : (
              <span className="px-4 py-10 text-center text-[12px] text-ink-3">Belum ada gambar desain.</span>
            )}
          </div>
          {canManage && (
            <div className="mt-2 flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                {url ? "Ganti Gambar" : "Pilih Gambar"}
              </button>
              {url && (
                <button type="button" className="btn" onClick={() => { setUrl(""); setMsg("Gambar dihapus. Klik Simpan Desain."); }}>
                  Hapus Gambar
                </button>
              )}
            </div>
          )}
        </div>

        {/* Teks */}
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Versi / Revisi desain</label>
            <input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              disabled={!canManage}
              placeholder="contoh: Final v2"
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Catatan desain (posisi logo, warna, revisi)</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={!canManage}
              rows={2}
              placeholder="contoh: Logo dada kiri 8x8cm, bordir; nama punggung sablon putih"
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-bold text-ink-2">Spesifikasi produk (bahan, warna, model, kerah, packing)</label>
            <textarea
              value={spec}
              onChange={(e) => setSpec(e.target.value)}
              disabled={!canManage}
              rows={3}
              placeholder="contoh: Cotton Combed 24s, warna navy, regular lengan pendek, kerah rib, packing per nama"
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-[13px]"
            />
          </div>
        </div>
      </div>

      {canManage && (
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className="btn btn-teal" onClick={onSave} disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan Desain"}
          </button>
          {msg && <span className="text-[12px] text-ink-2">{msg}</span>}
        </div>
      )}
      {!canManage && msg && <div className="mt-2 text-[12px] text-ink-2">{msg}</div>}
    </div>
  );
}
