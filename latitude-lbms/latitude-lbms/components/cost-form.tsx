"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addOrderCost, deleteOrderCost } from "@/app/(app)/orders/actions";
import { rp, tgl } from "@/lib/format";

export type CostRow = { id: string; description: string | null; amount: number; expense_date: string };

const KOMPONEN = ["Bahan Baku", "Jahit", "Sablon / Bordir", "Vendor Produksi", "Packaging", "Lainnya"];

export function CostForm({ orderId, costs }: { orderId: string; costs: CostRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setErr(null);
    start(async () => {
      const res = await addOrderCost(orderId, fd);
      if (res?.error) setErr(res.error);
      else { form.reset(); setOpen(false); router.refresh(); }
    });
  }

  function remove(id: string) {
    if (!confirm("Hapus biaya ini?")) return;
    start(async () => { await deleteOrderCost(id, orderId); router.refresh(); });
  }

  return (
    <div className="mt-3 border-t border-[var(--border)] pt-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[12.5px] font-extrabold text-ink-2">Rincian Biaya Produksi</h4>
        <button type="button" onClick={() => setOpen((v) => !v)} className="text-[12px] font-bold text-teal-2 hover:underline">
          {open ? "Tutup" : "+ Catat Biaya"}
        </button>
      </div>

      {open && (
        <form onSubmit={onSubmit} className="mt-2 flex flex-wrap items-end gap-2 rounded-xl border border-[var(--border)] bg-[var(--subtle)] p-3">
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-ink-3">Komponen</label>
            <select name="komponen" className="input !w-40 !py-2 text-[13px]">
              {KOMPONEN.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div className="flex flex-1 flex-col">
            <label className="text-[10px] font-bold text-ink-3">Keterangan (opsional)</label>
            <input name="keterangan" placeholder="mis. kain combed 30s 50m" className="input !py-2 text-[13px]" autoComplete="off" />
          </div>
          <div className="flex flex-col">
            <label className="text-[10px] font-bold text-ink-3">Nominal (Rp)</label>
            <input name="amount" type="number" min="1" required className="input !w-32 !py-2 text-[13px]" />
          </div>
          <button type="submit" disabled={pending} className="btn btn-teal !py-2 text-[12.5px] disabled:opacity-60">{pending ? "…" : "Simpan"}</button>
          {err && <p className="w-full text-[12px] font-semibold text-[#a5292f]">{err}</p>}
        </form>
      )}

      {costs.length > 0 && (
        <div className="mt-2 max-h-[180px] overflow-auto rounded-lg border border-[var(--border)]">
          <table className="w-full text-[12px]">
            <tbody>
              {costs.map((c) => (
                <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-2.5 py-1.5">{c.description || "Biaya"}</td>
                  <td className="px-2.5 py-1.5 text-ink-3">{tgl(c.expense_date)}</td>
                  <td className="px-2.5 py-1.5 text-right font-bold text-[#cf3b43]">{rp(c.amount)}</td>
                  <td className="px-2.5 py-1.5 text-right">
                    <button onClick={() => remove(c.id)} className="text-[11px] text-ink-3 hover:text-[#a5292f] hover:underline">hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
