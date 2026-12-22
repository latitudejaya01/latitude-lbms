"use client";

import { useState } from "react";

export function AiInsight() {
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setText(null);
    setNote(null);
    try {
      const res = await fetch("/api/ai-insight", { method: "POST" });
      const data = await res.json();
      setText(data.text ?? "Tidak ada hasil.");
      setNote(data.note ?? null);
      setSource(data.source ?? null);
    } catch {
      setText("Gagal memuat analisis.");
    }
    setLoading(false);
  }

  return (
    <div className="card p-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Asisten Analisis Bisnis</h3>
        <button className="btn btn-teal !py-1.5 text-[12.5px] disabled:opacity-60" onClick={run} disabled={loading}>
          {loading ? "Menganalisis…" : "✨ Jalankan Analisis"}
        </button>
      </div>
      {!text && !loading && (
        <p className="text-[12.5px] text-ink-3">
          Klik untuk membuat ringkasan kondisi bisnis & rekomendasi strategis dari seluruh data (penjualan, keuangan, produksi, stok).
        </p>
      )}
      {text && (
        <div className="whitespace-pre-wrap rounded-[12px] bg-[var(--subtle)] p-4 text-[13px] leading-relaxed">
          {text}
          {source && (
            <div className="mt-3 text-[11px] text-ink-3">
              Sumber: {source === "ai" ? "Analisis AI" : "Analisis berbasis aturan"}
              {note ? ` — ${note}` : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
