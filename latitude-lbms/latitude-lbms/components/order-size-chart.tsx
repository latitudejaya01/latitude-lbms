"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { saveOrderSizeChart, clearOrderSizeChart } from "@/app/(app)/size-charts/actions";

const BUCKET = "designs";
function safeName(n: string) { return n.replace(/[^\w.\-]+/g, "_").slice(-60); }

export function OrderSizeChart({
  orderId, autoJenis, autoUrl, autoKet, overridePath, overrideUrl, overrideNote, canManage,
}: {
  orderId: string;
  autoJenis: string | null;
  autoUrl: string | null;
  autoKet: string | null;
  overridePath: string | null;
  overrideUrl: string | null;
  overrideNote: string | null;
  canManage: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState(overrideNote ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const hasOverride = !!overridePath;

  async function upload(file: File) {
    setErr(null); setBusy(true);
    try {
      const supabase = createClient();
      const path = `${orderId}/sizechart/${Date.now()}-${safeName(file.name)}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type || "application/octet-stream" });
      if (upErr) { setErr(`Gagal upload: ${upErr.message}`); return; }
      const res = await saveOrderSizeChart(orderId, path, note);
      if (res?.error) { setErr(res.error); return; }
      router.refresh();
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveNote() {
    setBusy(true);
    const res = await saveOrderSizeChart(orderId, overridePath, note);
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    router.refresh();
  }

  async function removeOverride() {
    if (!confirm("Hapus size chart khusus order ini? Akan kembali memakai size chart pustaka.")) return;
    setBusy(true);
    await clearOrderSizeChart(orderId, overridePath);
    setNote("");
    setBusy(false);
    router.refresh();
  }

  const shownUrl = hasOverride ? overrideUrl : autoUrl;

  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Size Chart</h3>
        <span className="text-[12px] text-ink-3">{hasOverride ? "Khusus order ini" : autoJenis ? `Otomatis: ${autoJenis}` : "—"}</span>
      </div>
      <p className="mb-3 text-[12px] text-ink-3">
        {hasOverride
          ? "Order ini pakai size chart khusus (menggantikan pustaka). Tampil di cetakan WO."
          : autoJenis
            ? <>Otomatis mengikuti jenis <b>{autoJenis}</b> dari pustaka. {!autoUrl && <>Belum ada gambarnya — <Link href="/size-charts" className="text-teal-2 underline">isi di Pustaka Size Chart</Link>.</>}</>
            : <>Jenis produk belum cocok dengan pustaka. Upload khusus di bawah, atau atur di <Link href="/size-charts" className="text-teal-2 underline">Pustaka Size Chart</Link>.</>}
      </p>

      <div className="mb-3 flex h-40 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--subtle)]">
        {shownUrl ? (
          <a href={shownUrl} target="_blank" rel="noreferrer" className="block h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shownUrl} alt="Size chart" className="h-full w-full object-contain" />
          </a>
        ) : (
          <span className="text-[11px] text-ink-3">Belum ada gambar size chart</span>
        )}
      </div>
      {!hasOverride && autoKet && <p className="mb-3 text-[12px] text-ink-2">{autoKet}</p>}

      {canManage && (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--subtle)] p-3">
          <div className="mb-1 text-[12px] font-bold text-ink-2">{hasOverride ? "Ganti" : "Upload"} size chart khusus order ini (opsional)</div>
          <input ref={fileRef} type="file" accept="image/*,.pdf" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }}
            className="mb-2 block w-full cursor-pointer text-[11.5px] text-ink-2 file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-navy file:px-2.5 file:py-1 file:text-[11.5px] file:font-bold file:text-white disabled:opacity-60" />
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Keterangan size chart (opsional)" className="input w-full !py-2 text-[12px]" />
          <div className="mt-2 flex gap-2">
            <button onClick={saveNote} disabled={busy} className="rounded-lg bg-[#2bb6a3] px-3 py-1.5 text-[12px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "…" : "Simpan keterangan"}</button>
            {hasOverride && <button onClick={removeOverride} disabled={busy} className="rounded-lg px-3 py-1.5 text-[12px] font-bold text-ink-2 hover:bg-white">Pakai pustaka lagi</button>}
          </div>
          {err && <div className="mt-2 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
        </div>
      )}
    </div>
  );
}
