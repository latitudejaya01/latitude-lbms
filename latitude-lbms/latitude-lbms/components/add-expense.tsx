"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addExpense } from "@/app/(app)/finance/actions";
import { EXPENSE_CATEGORIES } from "@/lib/types";

export function AddExpense() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kategori, setKategori] = useState(EXPENSE_CATEGORIES[0].label);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const tipe = EXPENSE_CATEGORIES.find((c) => c.label === kategori)?.tipe ?? "Opex";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // Kirim KODE enum yang valid ke database (bukan label), agar tidak error.
    const found = EXPENSE_CATEGORIES.find((c) => c.label === kategori);
    fd.set("kategori", found?.cat ?? "lainnya");
    // Simpan label kategori ke keterangan bila keterangan dikosongkan.
    if (!String(fd.get("description") || "").trim()) fd.set("description", kategori);
    setErr(null);
    start(async () => {
      const res = await addExpense(fd);
      if (res?.error) setErr(res.error);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>+ Catat Pengeluaran</button>
      {open && (
        <div className="modal-overlay fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-3 sm:p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[520px] modal-pop rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Catat Pengeluaran</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="label">Kategori <span className="text-ink-3">({tipe})</span></label>
                <select name="kategori" className="input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="label">Keterangan</label>
                <input name="description" className="input" placeholder="mis. beli kain 100m" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Nominal (Rp)</label>
                <input name="amount" type="number" min="1" required className="input" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Metode</label>
                <select name="method" className="input">
                  <option value="transfer">Transfer</option>
                  <option value="tunai">Tunai</option>
                  <option value="kartu">Kartu</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Tanggal</label>
                <input name="expense_date" type="date" className="input" defaultValue={new Date().toISOString().slice(0, 10)} />
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "Menyimpan…" : "Simpan"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
