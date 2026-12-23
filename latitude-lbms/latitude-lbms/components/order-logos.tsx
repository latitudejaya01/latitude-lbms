"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { saveOrderLogo, clearOrderLogo } from "@/app/(app)/orders/designs-actions";

const BUCKET = "designs";
const SLOTS = [1, 2, 3, 4, 5];

export type LogoSlot = {
  slot: number;
  path: string | null;
  keterangan: string | null;
  signedUrl: string | null;
};

function safeName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-60);
}

export function OrderLogos({
  orderId,
  logos,
  canManage,
}: {
  orderId: string;
  logos: LogoSlot[];
  canManage: boolean;
}) {
  const router = useRouter();
  const bySlot = new Map(logos.map((l) => [l.slot, l]));
  const [ket, setKet] = useState<Record<number, string>>(
    Object.fromEntries(SLOTS.map((s) => [s, bySlot.get(s)?.keterangan ?? ""]))
  );
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const refs = useRef<Record<number, HTMLInputElement | null>>({});

  async function upload(slot: number, file: File) {
    setErr(null); setBusySlot(slot);
    try {
      const supabase = createClient();
      const path = `${orderId}/logos/slot-${slot}-${Date.now()}-${safeName(file.name)}`;
      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type || "application/octet-stream" });
      if (upErr) { setErr(`Gagal upload: ${upErr.message}`); return; }
      const res = await saveOrderLogo(orderId, slot, path, ket[slot] ?? "");
      if (res?.error) { setErr(res.error); return; }
      router.refresh();
    } finally {
      setBusySlot(null);
      if (refs.current[slot]) refs.current[slot]!.value = "";
    }
  }

  async function saveKet(slot: number) {
    setErr(null); setBusySlot(slot);
    const cur = bySlot.get(slot);
    const res = await saveOrderLogo(orderId, slot, cur?.path ?? null, ket[slot] ?? "");
    setBusySlot(null);
    if (res?.error) { setErr(res.error); return; }
    router.refresh();
  }

  async function clearSlot(slot: number) {
    if (!confirm(`Kosongkan slot logo ${slot}?`)) return;
    setBusySlot(slot);
    const cur = bySlot.get(slot);
    await clearOrderLogo(orderId, slot, cur?.path ?? null);
    setKet((p) => ({ ...p, [slot]: "" }));
    setBusySlot(null);
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Logo &amp; Penempatan Desain (5 slot)</h3>
        <span className="text-[12px] text-ink-3">{logos.filter((l) => l.path || l.keterangan).length}/5 terisi</span>
      </div>
      <p className="mb-3 text-[12px] text-ink-3">
        Taruh tiap logo/artwork beserta keterangannya (posisi, teknik, ukuran, warna). Semua ini tampil di cetakan Work Order.
      </p>

      {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SLOTS.map((slot) => {
          const cur = bySlot.get(slot);
          const busy = busySlot === slot;
          return (
            <div key={slot} className="rounded-xl border border-[var(--border)] bg-[var(--elev)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-extrabold text-white">Logo {slot}</span>
                {canManage && (cur?.path || cur?.keterangan) && (
                  <button onClick={() => clearSlot(slot)} disabled={busy} className="text-[11px] text-ink-3 hover:text-[#a5292f] hover:underline">Kosongkan</button>
                )}
              </div>

              <div className="mb-2 flex h-28 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--subtle)]">
                {cur?.signedUrl ? (
                  <a href={cur.signedUrl} target="_blank" rel="noreferrer" className="block h-full w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cur.signedUrl} alt={`Logo ${slot}`} className="h-full w-full object-contain" />
                  </a>
                ) : (
                  <span className="text-[11px] text-ink-3">Belum ada gambar</span>
                )}
              </div>

              {canManage && (
                <input
                  ref={(el) => { refs.current[slot] = el; }}
                  type="file"
                  accept="image/*,.pdf,.ai,.cdr,.eps,.svg,.psd"
                  disabled={busy}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(slot, f); }}
                  className="mb-2 block w-full cursor-pointer text-[11px] text-ink-2 file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-navy file:px-2.5 file:py-1 file:text-[11px] file:font-bold file:text-white disabled:opacity-60"
                />
              )}

              {canManage ? (
                <>
                  <textarea
                    value={ket[slot] ?? ""}
                    onChange={(e) => setKet((p) => ({ ...p, [slot]: e.target.value }))}
                    rows={2}
                    placeholder="Keterangan: posisi (dada kiri/punggung), teknik (DTF/bordir), ukuran, warna…"
                    className="input w-full !py-2 text-[12px]"
                  />
                  <button onClick={() => saveKet(slot)} disabled={busy} className="mt-2 rounded-lg bg-[#2bb6a3] px-3 py-1.5 text-[12px] font-extrabold text-[#06201c] disabled:opacity-60">
                    {busy ? "Menyimpan…" : "Simpan keterangan"}
                  </button>
                </>
              ) : (
                <p className="text-[12px] text-ink-2">{cur?.keterangan || "—"}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
