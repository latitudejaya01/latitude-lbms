"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { saveSizeChart, clearSizeChart } from "@/app/(app)/size-charts/actions";

const BUCKET = "designs";

export type ChartRow = { jenis: string; path: string | null; keterangan: string | null; signedUrl: string | null };

function safeName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-60);
}

export function SizeChartLibrary({ jenisList, charts }: { jenisList: string[]; charts: ChartRow[] }) {
  const router = useRouter();
  const byJenis = new Map(charts.map((c) => [c.jenis, c]));
  const [ket, setKet] = useState<Record<string, string>>(Object.fromEntries(jenisList.map((j) => [j, byJenis.get(j)?.keterangan ?? ""])));
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLInputElement | null>>({});

  async function upload(jenis: string, file: File) {
    setErr(null); setBusy(jenis);
    try {
      const supabase = createClient();
      const path = `size-charts/${jenis.replace(/[^\w]+/g, "_")}/${Date.now()}-${safeName(file.name)}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type || "application/octet-stream" });
      if (upErr) { setErr(`Gagal upload: ${upErr.message}`); return; }
      const res = await saveSizeChart(jenis, path, ket[jenis] ?? "");
      if (res?.error) { setErr(res.error); return; }
      router.refresh();
    } finally {
      setBusy(null);
      if (refs.current[jenis]) refs.current[jenis]!.value = "";
    }
  }

  async function saveKet(jenis: string) {
    setErr(null); setBusy(jenis);
    const cur = byJenis.get(jenis);
    const res = await saveSizeChart(jenis, cur?.path ?? null, ket[jenis] ?? "");
    setBusy(null);
    if (res?.error) { setErr(res.error); return; }
    router.refresh();
  }

  async function clear(jenis: string) {
    if (!confirm(`Hapus size chart ${jenis}?`)) return;
    setBusy(jenis);
    const cur = byJenis.get(jenis);
    await clearSizeChart(jenis, cur?.path ?? null);
    setKet((p) => ({ ...p, [jenis]: "" }));
    setBusy(null);
    router.refresh();
  }

  return (
    <div>
      {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {jenisList.map((jenis) => {
          const cur = byJenis.get(jenis);
          const b = busy === jenis;
          return (
            <div key={jenis} className="card p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[13.5px] font-extrabold">{jenis}</span>
                {(cur?.path || cur?.keterangan) && <button onClick={() => clear(jenis)} disabled={b} className="text-[11px] text-ink-3 hover:text-[#a5292f] hover:underline">Hapus</button>}
              </div>
              <div className="mb-2 flex h-36 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--subtle)]">
                {cur?.signedUrl ? (
                  <a href={cur.signedUrl} target="_blank" rel="noreferrer" className="block h-full w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cur.signedUrl} alt={`Size chart ${jenis}`} className="h-full w-full object-contain" />
                  </a>
                ) : (
                  <span className="text-[11px] text-ink-3">Belum ada size chart</span>
                )}
              </div>
              <input
                ref={(el) => { refs.current[jenis] = el; }}
                type="file" accept="image/*,.pdf" disabled={b}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(jenis, f); }}
                className="mb-2 block w-full cursor-pointer text-[11px] text-ink-2 file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-navy file:px-2.5 file:py-1 file:text-[11px] file:font-bold file:text-white disabled:opacity-60"
              />
              <textarea value={ket[jenis] ?? ""} onChange={(e) => setKet((p) => ({ ...p, [jenis]: e.target.value }))} rows={2} placeholder="Keterangan (opsional): satuan cm, toleransi, dll" className="input w-full !py-2 text-[12px]" />
              <button onClick={() => saveKet(jenis)} disabled={b} className="mt-2 rounded-lg bg-[#2bb6a3] px-3 py-1.5 text-[12px] font-extrabold text-[#06201c] disabled:opacity-60">{b ? "Menyimpan…" : "Simpan"}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
