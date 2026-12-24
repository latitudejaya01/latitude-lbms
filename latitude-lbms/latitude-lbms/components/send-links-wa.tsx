"use client";

import { useState, useTransition } from "react";
import { sendOrderLinksWA } from "@/app/(app)/orders/wa-actions";

// Tombol kirim link Status + Approval desain ke WA customer (setelah WO di-ACC).
// Dua mode otomatis:
//  - Gateway AKTIF (token diisi): sekali tekan -> pesan terkirim sendiri ke WA customer.
//  - Gateway MATI (default/gratis): sekali tekan -> WhatsApp kebuka, pesan + link sudah siap, tinggal kirim.
export function SendLinksWA({
  orderId,
  waLink,
  gatewayOn,
}: {
  orderId: string;
  waLink: string | null;
  gatewayOn: boolean;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [fallback, setFallback] = useState<string | null>(null);

  // ---- Mode GRATIS (1-ketuk): anchor langsung, paling andal (tanpa popup-block) ----
  if (!gatewayOn) {
    if (!waLink) {
      return (
        <div className="flex flex-col items-start gap-1">
          <button type="button" disabled className="btn opacity-50" title="Nomor WA customer belum diisi">
            📲 Kirim Status & Approval ke WA
          </button>
          <span className="text-[11px] text-ink-3">Nomor WA customer belum diisi/valid — lengkapi di menu Customer.</span>
        </div>
      );
    }
    return (
      <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-teal">
        📲 Kirim Status & Approval ke WA
      </a>
    );
  }

  // ---- Mode OTOMATIS (gateway aktif) ----
  function go() {
    setMsg(null);
    setFallback(null);
    start(async () => {
      const r = await sendOrderLinksWA(orderId);
      if (!r.ok) {
        setMsg("❌ " + (r.error || "Gagal memproses."));
        return;
      }
      if (!r.phone) {
        setMsg("Nomor WA customer belum diisi/valid — lengkapi di menu Customer.");
        return;
      }
      if (r.gatewaySent) {
        setMsg("✅ Terkirim otomatis ke WA customer.");
        return;
      }
      // gateway gagal -> sediakan link manual untuk diklik
      setMsg("Auto-kirim gagal" + (r.gatewayError ? " (" + r.gatewayError + ")" : "") + ". Kirim manual:");
      setFallback(r.waLink ?? null);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={go} disabled={pending} className="btn btn-teal">
        {pending ? "Mengirim…" : "📲 Kirim Status & Approval ke WA"}
      </button>
      {msg && <span className="max-w-[280px] text-right text-[11px] text-ink-3">{msg}</span>}
      {fallback && (
        <a href={fallback} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold text-teal-2 underline">
          Buka WhatsApp manual →
        </a>
      )}
    </div>
  );
}
