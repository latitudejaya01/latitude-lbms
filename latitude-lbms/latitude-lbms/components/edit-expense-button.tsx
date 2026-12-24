"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EXPENSE_CATEGORIES } from "@/lib/types";
import { updateExpense } from "@/app/(app)/finance/actions";

type Exp = { id: string; kategori: string; description?: string | null; amount: number; method?: string | null; expense_date: string };

export function EditExpenseButton({ e }: { e: Exp }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    setErr(null);
    start(async () => {
      const res = await updateExpense(e.id, fd);
      if ((res as any)?.error) setErr((res as any).error);
      else { setOpen(false); router.refresh(); }
    });
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="mr-2 text-[11.5px] font-semibold text-ink-2 hover:underline">Edit</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(ev) => ev.target === ev.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[460px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Edit Pengeluaran</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="space-y-3.5 p-5">
              <div className="flex flex-col gap-1.5">
                <label className="label">Kategori</label>
                <select name="kategori" className="input" defaultValue={e.kategori}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Keterangan</label>
                <input name="description" className="input" defaultValue={e.description ?? ""} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="label">Nominal (Rp)</label>
                  <input name="amount" type="number" min="1" required className="input" defaultValue={e.amount} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">Tanggal</label>
                  <input name="expense_date" type="date" className="input" defaultValue={(e.expense_date || "").slice(0, 10)} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Metode</label>
                <select name="method" className="input" defaultValue={e.method || "transfer"}>
                  <option value="transfer">Transfer</option>
                  <option value="tunai">Tunai</option>
                  <option value="kartu">Kartu</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "Menyimpan…" : "Simpan Perubahan"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
