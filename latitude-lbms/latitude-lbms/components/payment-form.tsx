"use client";

import { useState, useTransition } from "react";
import { addPayment } from "@/app/(app)/orders/actions";
import { BANKS } from "@/lib/banks";

export function PaymentForm({ orderId, sisa }: { orderId: string; sisa: number }) {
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
    const extra = String(fd.get("notes") || "").trim();
    const parts: string[] = [];
    if (bank) parts.push(an ? `${bank} a.n. ${an}` : bank);
    else if (an) parts.push(`a.n. ${an}`);
    const composed = [parts.join(" "), extra].filter(Boolean).join(" — ");
    start(async () => {
      const res = await addPayment(orderId, {
        type: String(fd.get("type") || "dp"),
        amount: Number(fd.get("amount") || 0),
        method: String(fd.get("method") || "transfer"),
        paid_at: String(fd.get("paid_at") || ""),
        notes: composed,
      });
      if (res?.error) setErr(res.error);
      else setOpen(false);
    });
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)}>
        + Catat Pembayaran
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <form onSubmit={onSubmit} className="w-full max-w-[460px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Catat Pembayaran</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="space-y-3.5 p-5">
              <div className="flex flex-col gap-1.5">
                <label className="label">Jenis</label>
                <select name="type" className="input" defaultValue="dp">
                  <option value="dp">DP (Uang Muka)</option>
                  <option value="pelunasan">Pelunasan</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Nominal (Rp)</label>
                <input name="amount" type="number" min="1" required className="input" placeholder={sisa > 0 ? "Sisa: " + sisa : ""} />
                {sisa > 0 && <span className="text-[11px] text-ink-3">Sisa tagihan saat ini: Rp {sisa.toLocaleString("id-ID")}</span>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="label">Metode</label>
                  <select name="method" className="input" defaultValue="transfer">
                    <option value="transfer">Transfer</option>
                    <option value="tunai">Tunai</option>
                    <option value="qris">QRIS</option>
                    <option value="kartu">Kartu</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">Tanggal</label>
                  <input name="paid_at" type="date" className="input" defaultValue={today} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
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
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Catatan tambahan (opsional)</label>
                <input name="notes" className="input" placeholder="mis. no. rekening, keterangan lain" />
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">
                {pending ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
