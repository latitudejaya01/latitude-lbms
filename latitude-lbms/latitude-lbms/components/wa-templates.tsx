"use client";

import { useState } from "react";
import { normalizePhone } from "@/components/wa-button";

type Props = {
  phone: string | null;
  namaPic: string;
  companyName: string;
  woNo: string;
  total: number;
  paid: number;
  sisa: number;
  dp: number;
  bankName: string;
  bankNo: string;
  bankAtasnama: string;
  deadline: string | null;
};

const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export function WaTemplates(p: Props) {
  const bank = `${p.bankName} ${p.bankNo}\na.n. ${p.bankAtasnama}`;
  const hi = `Halo ${p.namaPic || "Kak"} 👋`;

  const TEMPLATES: Record<string, { label: string; text: string }> = {
    order_masuk: {
      label: "📥 Konfirmasi order masuk",
      text:
        `${hi}\n\nTerima kasih sudah order di *${p.companyName}* 🙏\n\n` +
        `No. WO: *${p.woNo}*\nTotal: *${rupiah(p.total)}*\n\n` +
        `Untuk memulai produksi, mohon DP 50% sebesar *${rupiah(p.dp)}*.\n\n` +
        `Transfer ke:\n${bank}\n\nMohon konfirmasi setelah transfer ya 🙏`,
    },
    dp_diterima: {
      label: "✅ DP diterima",
      text:
        `${hi}\n\nDP untuk order *${p.woNo}* sudah kami terima ✅\n\n` +
        `Sudah dibayar: *${rupiah(p.paid)}*\nSisa pelunasan: *${rupiah(p.sisa)}*\n\n` +
        `Pesanan langsung masuk antrian produksi. Kami kabari perkembangannya 🙌`,
    },
    order_siap: {
      label: "📦 Order siap / selesai",
      text:
        `${hi}\n\nKabar baik! Pesanan *${p.woNo}* sudah *SELESAI* dan siap 🎉\n\n` +
        (p.sisa > 0
          ? `Sebelum pengiriman/pengambilan, mohon pelunasan sisa *${rupiah(p.sisa)}*.\n\nTransfer ke:\n${bank}\n\n`
          : `Pembayaran sudah *LUNAS* ✅.\n\n`) +
        `Mohon info untuk pengiriman/pengambilannya ya 🙏`,
    },
    reminder: {
      label: "⏰ Reminder pelunasan",
      text:
        `${hi}\n\nMengingatkan dengan hormat untuk order *${p.woNo}* 🙏\n\n` +
        `Total: ${rupiah(p.total)}\nSudah dibayar: ${rupiah(p.paid)}\n` +
        `*Sisa: ${rupiah(p.sisa)}*\n\n` +
        `Transfer ke:\n${bank}\n\nTerima kasih banyak 🙏`,
    },
    tanya_desain: {
      label: "🎨 Follow-up approval desain",
      text:
        `${hi}\n\nUntuk order *${p.woNo}*, mohon dicek kembali desain/mockup yang kami kirim 🎨\n\n` +
        `Kalau sudah oke, kami lanjut ke produksi ya. Kalau ada revisi, silakan infokan 🙏`,
    },
  };

  const [key, setKey] = useState("order_masuk");
  const t = TEMPLATES[key];

  function send() {
    const n = normalizePhone(p.phone);
    if (!n) {
      alert("Nomor WhatsApp customer belum diisi/valid. Lengkapi dulu di menu Customer & CRM.");
      return;
    }
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(t.text)}`, "_blank");
  }

  return (
    <div className="card p-5">
      <h3 className="mb-3 text-[14px] font-extrabold">Kirim WhatsApp ke Customer</h3>
      <div className="flex flex-wrap items-center gap-2">
        <select value={key} onChange={(e) => setKey(e.target.value)} className="input !w-auto !py-2 text-[13px]">
          {Object.entries(TEMPLATES).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button type="button" onClick={send} className="btn btn-teal !py-2">💬 Buka WhatsApp</button>
      </div>
      <pre className="mt-3 max-h-[220px] overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--subtle)] p-3 font-sans text-[12.5px] text-ink-2">
{t.text}
      </pre>
      <p className="mt-1.5 text-[11px] text-ink-3">Pesan sudah terisi otomatis. Klik “Buka WhatsApp”, lalu tinggal tekan kirim.</p>
    </div>
  );
}
