"use client";
import { useEffect, useState } from "react";

const rpf = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export function PayOnline({ orderId, total, paid }: { orderId: string; total: number; paid: number }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const sisa = Math.max(0, total - paid);
  const dp = Math.max(0, Math.round(total * 0.5) - paid);

  useEffect(() => { (async () => { try { const r = await fetch("/api/midtrans/config"); const j = await r.json(); setOn(!!j.configured); } catch { /* ignore */ } })(); }, []);

  if (!on || sisa <= 0) return null;

  async function pay(kind: "dp" | "full") {
    setErr(null); setBusy(kind);
    try {
      const r = await fetch("/api/midtrans/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, kind }) });
      const j = await r.json();
      if (j.ok && j.redirect_url) { window.location.href = j.redirect_url; return; }
      setErr(j.error || "Gagal memulai pembayaran."); setBusy(null);
    } catch { setErr("Gagal terhubung ke server pembayaran."); setBusy(null); }
  }

  return (
    <div className="mt-3 rounded-xl border border-[#cdeee8] bg-[#e7f7f4] px-4 py-3">
      <div className="text-[13px] font-extrabold text-[#135a50]">💳 Bayar Online</div>
      <div className="mb-2 text-[11.5px] text-[#2a7a6f]">QRIS, transfer bank, GoPay, ShopeePay, kartu — instan & aman.</div>
      <div className="flex flex-wrap gap-2">
        {dp > 0 && (
          <button onClick={() => pay("dp")} disabled={!!busy} className="rounded-xl bg-[#2bb6a3] px-4 py-2.5 text-[13px] font-extrabold text-[#06201c] disabled:opacity-60">
            {busy === "dp" ? "Memproses…" : `Bayar DP ${rpf(dp)}`}
          </button>
        )}
        <button onClick={() => pay("full")} disabled={!!busy} className="rounded-xl border border-[#2bb6a3] px-4 py-2.5 text-[13px] font-extrabold text-[#135a50] disabled:opacity-60">
          {busy === "full" ? "Memproses…" : `Bayar ${dp > 0 ? "Lunas" : "Sisa"} ${rpf(sisa)}`}
        </button>
      </div>
      {err && <div className="mt-2 text-[12px] font-semibold text-[#a5292f]">{err}</div>}
    </div>
  );
}
