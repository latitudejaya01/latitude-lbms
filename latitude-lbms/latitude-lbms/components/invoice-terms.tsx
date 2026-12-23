"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateInvoiceTerms } from "@/app/(app)/orders/actions";

const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export function InvoiceTerms({
  orderId,
  subtotal,
  discount,
  taxPercent,
  dueDate,
  canManage,
}: {
  orderId: string;
  subtotal: number;
  discount: number;
  taxPercent: number;
  dueDate: string | null;
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [disc, setDisc] = useState(String(discount || ""));
  const [tax, setTax] = useState(String(taxPercent || ""));
  const [due, setDue] = useState(dueDate ?? "");
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const d = Number(disc) || 0;
  const t = Number(tax) || 0;
  const afterDisc = Math.max(0, subtotal - d);
  const ppn = Math.round(afterDisc * t / 100);
  const grand = afterDisc + ppn;

  function save() {
    const fd = new FormData();
    fd.set("discount", String(d));
    fd.set("tax_percent", String(t));
    if (due) fd.set("due_date", due);
    setErr(null);
    start(async () => {
      const res = await updateInvoiceTerms(orderId, fd);
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }

  return (
    <div className="card p-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Invoice — Diskon, PPN & Jatuh Tempo</h3>
        {canManage && <button type="button" onClick={() => setOpen((v) => !v)} className="text-[12px] font-bold text-teal-2 hover:underline">{open ? "Tutup" : "Atur"}</button>}
      </div>

      <div className="grid grid-cols-2 gap-y-1 text-[13px]">
        <span className="text-ink-2">Subtotal</span><span className="text-right font-semibold">{rupiah(subtotal)}</span>
        {d > 0 && (<><span className="text-ink-2">Diskon</span><span className="text-right text-[#cf3b43]">− {rupiah(d)}</span></>)}
        {t > 0 && (<><span className="text-ink-2">PPN {t}%</span><span className="text-right">+ {rupiah(ppn)}</span></>)}
        <span className="mt-1 border-t border-[var(--border)] pt-1 font-extrabold">Total Tagihan</span>
        <span className="mt-1 border-t border-[var(--border)] pt-1 text-right text-[15px] font-extrabold text-teal-2">{rupiah(grand)}</span>
        {due && (<><span className="text-ink-2">Jatuh tempo</span><span className="text-right font-semibold">{new Date(due).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</span></>)}
      </div>

      {open && canManage && (
        <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-[var(--border)] bg-[var(--subtle)] p-3">
          <div className="flex flex-col"><label className="text-[10px] font-bold text-ink-3">Diskon (Rp)</label><input type="number" min="0" value={disc} onChange={(e) => setDisc(e.target.value)} className="input !w-32 !py-2 text-[13px]" /></div>
          <div className="flex flex-col"><label className="text-[10px] font-bold text-ink-3">PPN (%)</label><input type="number" min="0" step="0.1" value={tax} onChange={(e) => setTax(e.target.value)} className="input !w-24 !py-2 text-[13px]" /></div>
          <div className="flex flex-col"><label className="text-[10px] font-bold text-ink-3">Jatuh tempo</label><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="input !py-2 text-[13px]" /></div>
          <button type="button" disabled={pending} onClick={save} className="btn btn-teal !py-2 text-[12.5px] disabled:opacity-60">{pending ? "…" : "Simpan"}</button>
          {err && <p className="w-full text-[12px] font-semibold text-[#a5292f]">{err}</p>}
        </div>
      )}
    </div>
  );
}
