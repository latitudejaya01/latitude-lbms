"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveNameList } from "@/app/(app)/orders/actions";

type Row = { no: number | null; nama: string; size: string | null };
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

export function NameListEditor({ orderId, rows, canManage }: { orderId: string; rows: Row[]; canManage: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(rows.map((r) => `${r.nama}${r.size ? " " + r.size : ""}`).join("\n"));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const rekap = SIZES.map((s) => ({ s, n: rows.filter((r) => (r.size || "").toUpperCase() === s).length }));
  const total = rows.length;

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
          <button className="btn !py-1.5 text-[12.5px]" onClick={() => setOpen((v) => !v)}>
            {open ? "Tutup editor" : "Edit daftar"}
          </button>
        )}
      </div>

      {total > 0 && (
        <div className="mb-3 flex flex-wrap gap-2 text-[12px]">
          {rekap.map((r) => (
            <span key={r.s} className="rounded-md bg-[var(--field)] px-2.5 py-1 font-bold">
              {r.s}: {r.n}
            </span>
          ))}
          <span className="rounded-md bg-teal/15 px-2.5 py-1 font-extrabold text-teal-2">Total: {total}</span>
        </div>
      )}

      {open && (
        <div className="mb-3">
          <p className="mb-1.5 text-[12px] text-ink-3">
            Satu nama per baris. Format: <code>Nama XL</code> atau <code>Nama, XL</code> (size: XS/S/M/L/XL/XXL/XXXL).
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
        <div className="max-h-[220px] overflow-auto rounded-lg border border-[var(--border)]">
          <table className="w-full text-[12px]">
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-[var(--border)] last:border-0">
                  <td className="w-8 px-2 py-1.5 text-ink-3">{r.no ?? i + 1}</td>
                  <td className="px-2 py-1.5 font-semibold">{r.nama}</td>
                  <td className="w-12 px-2 py-1.5 text-right font-bold">{r.size}</td>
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
