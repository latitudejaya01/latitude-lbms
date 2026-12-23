"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { applyVoucherToOrder } from "@/app/(app)/vouchers/actions";
import { rp } from "@/lib/format";

export function OrderVoucher({ orderId, canManage }: { orderId: string; canManage: boolean }) {
  const router = useRouter();
  const [kode, setKode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!canManage) return null;

  async function apply() {
    setErr(null); setMsg(null); setBusy(true);
    const res = await applyVoucherToOrder(orderId, kode);
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setMsg(`Voucher diterapkan — diskon ${rp(res?.diskon ?? 0)}. Cek bagian Invoice.`);
    setKode(""); router.refresh();
  }

  return (
    <div className="card p-5">
      <h3 className="mb-1 text-[14px] font-extrabold">Terapkan Voucher</h3>
      <p className="mb-3 text-[12px] text-ink-3">Masukkan kode voucher — otomatis jadi diskon order (muncul di Invoice).</p>
      <div className="flex gap-2">
        <input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="KODE VOUCHER" className="input !py-2 text-[13px] uppercase" />
        <button onClick={apply} disabled={busy || !kode.trim()} className="shrink-0 rounded-xl bg-[#2bb6a3] px-5 py-2.5 text-[13px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "…" : "Terapkan"}</button>
      </div>
      {msg && <div className="mt-2 rounded-[10px] bg-[#e5f5ec] px-3 py-2 text-[12.5px] font-semibold text-[#167a42]">{msg}</div>}
      {err && <div className="mt-2 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
    </div>
  );
}
