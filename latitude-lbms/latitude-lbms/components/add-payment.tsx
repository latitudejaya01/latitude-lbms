"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addPayment } from "@/app/(app)/finance/actions";
import { BANKS } from "@/lib/banks";

type Opt = { id: string; label: string };

export function AddPayment({ orders }: { orders: Opt[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    // Rangkai catatan: "BCA a.n. Budi — catatan tambahan"
    const bank = String(fd.get("bank") || "").trim();
    const an = String(fd.get("an") || "").trim();
    const extra = String(fd.get("notes_extra") || "").trim();
    const parts: string[] = [];
    if (bank) parts.push(an ? `${bank} a.n. ${an}` : bank);
    else if (an) parts.push(`a.n. ${an}`);
    fd.set("notes", [parts.join(" "), extra].filter(Boolean).join(" — "));
    start(async () => {
      const res = await addPayment(fd);
      if (res?.error) setErr(res.error);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)} disabled={orders.length === 0}>
        + Catat Pembayaran
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[520px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Catat Pembayaran</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="label">Order (Work Order)</label>
                <select name="order_id" required className="input">
                  {orders.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Jenis</label>
                <select name="type" className="input">
                  <option value="dp">DP</option>
                  <option value="pelunasan">Pelunasan</option>
                  <option value="refund">Refund</option>
                </select>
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
                <label className="label">Nominal (Rp)</label>
                <input name="amount" type="number" min="1" required className="input" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Tanggal</label>
                <input name="paid_at" type="date" className="input" defaultValue={new Date().toISOString().slice(0, 10)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Bank / E-Wallet</label>
                <select name="bank" className="input" defaultValue="">
                  <option value="">— Pilih —</option>
                  {BANKS.map((g) => (
                    <optgroup key={g.grup} label={g.grup}>
                      {g.items.map((b) => <option key={b} value={b}>{b}</option>)}
                    </optgroup>
                  ))}
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">a.n. (atas nama)</label>
                <input name="an" className="input" placeholder="mis. Budi Santoso" />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="label">Catatan tambahan (opsional)</label>
                <input name="notes_extra" className="input" placeholder="mis. no. rekening, keterangan lain" />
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
