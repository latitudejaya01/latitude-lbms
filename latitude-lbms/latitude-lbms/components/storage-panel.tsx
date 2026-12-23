"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storageCleanupPreview, storageCleanupRun } from "@/app/(app)/dashboard/storage-actions";

const CAP = 1024 * 1024 * 1024; // ±1 GB (paket gratis Supabase)

function mb(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) return (bytes / 1024 / 1024 / 1024).toFixed(2) + " GB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

export function StoragePanel({ bytes, files }: { bytes: number; files: number }) {
  const router = useRouter();
  const [preview, setPreview] = useState<{ files: number; orders: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pct = Math.min(100, Math.round((bytes / CAP) * 100));
  const tone = pct >= 85 ? "#cf3b43" : pct >= 60 ? "#c7891a" : "#2bb6a3";

  async function hitung() {
    setErr(null); setMsg(null); setBusy(true);
    const res = await storageCleanupPreview();
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setPreview({ files: res.files ?? 0, orders: res.orders ?? 0 });
  }

  async function bersihkan() {
    if (!preview) return;
    if (!confirm(`Hapus ${preview.files} file (mentahan, logo, size chart) dari ${preview.orders} order yang sudah selesai?\n\nFoto after-sales & data order TIDAK terhapus. Tindakan ini permanen — pastikan sudah backup.`)) return;
    setBusy(true); setErr(null); setMsg(null);
    const res = await storageCleanupRun();
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setMsg(`Selesai. ${res.files ?? 0} file dari ${res.orders ?? 0} order dibersihkan.`);
    setPreview(null);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Penyimpanan (Storage)</h3>
        <span className="text-[12px] text-ink-3">{files} file</span>
      </div>
      <p className="mb-3 text-[12px] text-ink-3">Pemakaian file yang diupload (mentahan, logo, size chart, foto). Batas paket gratis ±1 GB.</p>

      <div className="mb-1 flex items-center justify-between text-[12.5px]">
        <span className="font-bold">{mb(bytes)} <span className="font-normal text-ink-3">/ ±1 GB</span></span>
        <span className="font-bold" style={{ color: tone }}>{pct}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--subtle)]">
        <div className="h-full rounded-full transition-all" style={{ width: pct + "%", background: tone }} />
      </div>
      {pct >= 85 && <p className="mt-2 text-[12px] font-semibold text-[#a5292f]">Hampir penuh — bersihkan file order selesai atau pertimbangkan upgrade.</p>}

      <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--subtle)] p-3">
        <div className="text-[12.5px] font-bold text-ink-2">Arsip &amp; Bersihkan</div>
        <p className="mt-0.5 text-[11.5px] text-ink-3">Hapus file mentahan/logo/size chart dari order yang <b>sudah selesai</b> untuk mengosongkan ruang. Foto after-sales &amp; data order tetap aman. Disarankan backup dulu (menu Laporan → Backup).</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button onClick={hitung} disabled={busy} className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-[12px] font-bold text-ink-2 hover:bg-white disabled:opacity-60">{busy && !preview ? "Menghitung…" : "Hitung yang bisa dibersihkan"}</button>
          {preview && (
            <button onClick={bersihkan} disabled={busy || preview.files === 0} className="rounded-lg bg-[#cf3b43] px-3 py-1.5 text-[12px] font-extrabold text-white disabled:opacity-60">
              {busy ? "Membersihkan…" : `Bersihkan ${preview.files} file (permanen)`}
            </button>
          )}
        </div>
        {preview && <p className="mt-2 text-[12px] text-ink-2">{preview.orders} order selesai · <b>{preview.files} file</b> siap dibersihkan.{preview.files === 0 && " Tidak ada yang perlu dibersihkan."}</p>}
        {msg && <div className="mt-2 rounded-[10px] bg-[#e5f5ec] px-3 py-2 text-[12.5px] font-semibold text-[#167a42]">{msg}</div>}
        {err && <div className="mt-2 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
      </div>
    </div>
  );
}
