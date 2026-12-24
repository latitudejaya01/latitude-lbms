"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updatePayment, deletePayment } from "@/app/(app)/orders/actions";

type P = { id: string; type: string; amount: number; method: string | null; paid_at: string };

export function PaymentRowActions({ p, orderId }: { p: P; orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await updatePayment(p.id, orderId, {
        type: String(fd.get("type") || "dp"),
        amount: Number(fd.get("amount") || 0),
        method: String(fd.get("method") || "transfer"),
        paid_at: String(fd.get("paid_at") || ""),
      });
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }

  function hapus() {
    if (!confirm("Hapus pembayaran ini? Tindakan ini tidak bisa dibatalkan.")) return;
    start(async () => {
      const res = await deletePayment(p.id, orderId);
      if (res?.error) alert(res.error);
      else router.refresh();
    });
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-[11.5px] font-semibold text-ink-2 hover:underline">Edit</button>
      <button onClick={hapus} disabled={pending} className="ml-2 text-[11.5px] font-semibold text-[#c0392b] hover:underline disabled:opacity-50">Hapus</button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[460px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Edit Pembayaran</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="space-y-3.5 p-5">
              <div className="flex flex-col gap-1.5">
                <label className="label">Jenis</label>
                <select name="type" className="input" defaultValue={p.type}>
                  <option value="dp">DP (Uang Muka)</option>
                  <option value="pelunasan">Pelunasan</option>
                  <option value="refund">Refund</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Nominal (Rp)</label>
                <input name="amount" type="number" min="1" required className="input" defaultValue={p.amount} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="label">Metode</label>
                  <select name="method" className="input" defaultValue={p.method || "transfer"}>
                    <option value="transfer">Transfer</option>
                    <option value="tunai">Tunai</option>
                    <option value="qris">QRIS</option>
                    <option value="kartu">Kartu</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">Tanggal</label>
                  <input name="paid_at" type="date" className="input" defaultValue={(p.paid_at || "").slice(0, 10)} />
                </div>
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
