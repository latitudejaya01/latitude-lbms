"use client";
import { useState } from "react";

export function DigestActions({ waLink, text }: { waLink: string | null; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {waLink ? (
        <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-teal">📲 Kirim ke WhatsApp saya</a>
      ) : (
        <span className="text-[12px] text-ink-3">Nomor kontak perusahaan belum diisi (menu Pengaturan).</span>
      )}
      <button type="button" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="btn">
        {copied ? "✓ Tersalin" : "📋 Salin teks"}
      </button>
    </div>
  );
}
