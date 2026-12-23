"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveNameList } from "@/app/(app)/orders/actions";
import { tidyNameList } from "@/app/(app)/orders/namelist-actions";
import { normalizeSize, sortSizes, sortRowsBySize } from "@/lib/sizes";

type Row = { no: number | null; nama: string; size: string | null; no_punggung?: string | null; catatan?: string | null };

export function NameListEditor({ orderId, rows: rawRows, canManage }: { orderId: string; rows: Row[]; canManage: boolean }) {
  const router = useRouter();
  const rows = sortRowsBySize(rawRows); // tampil rapi (kecil → besar) walau data lama
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(rows.map((r) => `${r.nama}${r.size ? " " + r.size : ""}`).join("\n"));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const rekapMap = new Map<string, number>();
  rows.forEach((r) => {
    if (!r.size) return;
    const s = normalizeSize(r.size);
    rekapMap.set(s, (rekapMap.get(s) ?? 0) + 1);
  });
  const rekap = sortSizes(Array.from(rekapMap, ([s, n]) => ({ s, size_label: s, n })));
  const total = rows.length;
  const hasBack = rows.some((r) => r.no_punggung);
  const hasNote = rows.some((r) => r.catatan);

  function save() {
    setErr(null);
    start(async () => {
      const res = await saveNameList(orderId, text);
      if (res?.error) setErr(res.error);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Data Ukuran & Daftar Nama ({total})</h3>
        {canManage && (
          <div className="flex gap-2">
            {total > 1 && (
              <button
                className="btn !py-1.5 text-[12.5px] disabled:opacity-60"
                disabled={pending}
                onClick={() => start(async () => { await tidyNameList(orderId); router.refresh(); })}
                title="Urutkan ulang dari ukuran terkecil ke terbesar & nomori ulang"
              >
                {pending ? "Merapikan…" : "↕ Rapikan sekarang"}
              </button>
            )}
            <button className="btn btn-teal !py-1.5 text-[12.5px]" onClick={() => setOpen((v) => !v)}>
              {open ? "Tutup editor" : "Edit daftar"}
            </button>
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="mb-3 flex flex-wrap gap-2 text-[12px]">
          {rekap.map((r) => (
            <span key={r.size_label} className="rounded-md bg-[var(--field)] px-2.5 py-1 font-bold">
              {r.size_label}: {r.n}
            </span>
          ))}
          <span className="rounded-md bg-teal/15 px-2.5 py-1 font-extrabold text-teal-2">Total: {total}</span>
        </div>
      )}

      {open && (
        <div className="mb-3">
          <p className="mb-1.5 text-[12px] text-ink-3">
            Satu nama per baris. Format: <code>Nama XL</code> atau <code>Nama, XL</code>. Ukuran bebas (XL, 2xl, Medium, Kecil, All Size, 30…) — sistem merapikan &amp; mengurutkan otomatis saat disimpan.
          </p>
          <textarea
            className="input min-h-[160px] font-mono text-[12px]"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"1. Budi XL\n2. Sari M\n3. Andi, L"}
          />
          {err && <div className="mt-2 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
          <div className="mt-2 flex justify-end">
            <button className="btn btn-teal disabled:opacity-60" disabled={pending} onClick={save}>
              {pending ? "Menyimpan…" : "Simpan Daftar"}
            </button>
          </div>
        </div>
      )}

      {total > 0 ? (
        <div className="max-h-[260px] overflow-auto rounded-lg border border-[var(--border)]">
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-[var(--elev)]">
              <tr className="text-left text-[10.5px] uppercase text-ink-3">
                <th className="w-8 px-2 py-1.5">No</th>
                <th className="px-2 py-1.5">Nama</th>
                {hasBack && <th className="w-14 px-2 py-1.5">No Pgg</th>}
                <th className="w-12 px-2 py-1.5 text-right">Ukuran</th>
                {hasNote && <th className="px-2 py-1.5">Catatan</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-[var(--border)]">
                  <td className="w-8 px-2 py-1.5 text-ink-3">{i + 1}</td>
                  <td className="px-2 py-1.5 font-semibold">{r.nama}</td>
                  {hasBack && <td className="px-2 py-1.5">{r.no_punggung ?? "-"}</td>}
                  <td className="w-12 px-2 py-1.5 text-right font-bold">{r.size ? normalizeSize(r.size) : "-"}</td>
                  {hasNote && <td className="px-2 py-1.5 text-ink-3">{r.catatan ?? ""}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-[12.5px] text-ink-3">Belum ada daftar nama. {canManage && "Klik “Edit daftar” untuk menambah."}</p>
      )}
    </div>
  );
}
