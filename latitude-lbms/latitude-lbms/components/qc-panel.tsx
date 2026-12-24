"use client";

import { useState, useTransition } from "react";
import { saveQc } from "@/app/(app)/orders/qc-actions";

const QC_DEFAULT = [
  "Jahitan rapi & kuat",
  "Ukuran sesuai pesanan",
  "Bahan & warna sesuai",
  "Sablon/bordir sesuai desain",
  "Jumlah (pcs) sesuai",
  "Bersih dari noda & sisa benang",
  "Packing rapi & lengkap",
];

export function QcPanel({
  orderId, savedChecklist, savedStatus, savedNote,
}: {
  orderId: string;
  savedChecklist: { label: string; ok: boolean }[] | null;
  savedStatus: string | null;
  savedNote: string | null;
}) {
  const savedMap = new Map((savedChecklist ?? []).map((i) => [i.label, i.ok]));
  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    QC_DEFAULT.forEach((l) => (o[l] = savedMap.get(l) ?? false));
    return o;
  });
  const [status, setStatus] = useState(savedStatus || "pending");
  const [note, setNote] = useState(savedNote || "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const done = QC_DEFAULT.filter((l) => checks[l]).length;

  function save(newStatus?: string) {
    const st = newStatus || status;
    setMsg(null);
    start(async () => {
      const r = await saveQc(orderId, { checklist: QC_DEFAULT.map((l) => ({ label: l, ok: !!checks[l] })), status: st, note });
      if (!r.ok) { setMsg("❌ " + (r.error || "Gagal menyimpan")); return; }
      setStatus(st); setMsg("✓ QC tersimpan.");
    });
  }

  const stChip = status === "lolos" ? { t: "✅ Lolos QC", c: "bg-[#e5f5ec] text-[#167a42]" }
    : status === "revisi" ? { t: "⚠️ Perlu Revisi", c: "bg-[#fbe7e8] text-[#a5292f]" }
    : { t: "Belum diperiksa", c: "bg-[#f1f3f6] text-[#70798a]" };

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[14.5px] font-extrabold">Quality Control (QC)</h3>
        <span className={"rounded-full px-2.5 py-0.5 text-[11.5px] font-bold " + stChip.c}>{stChip.t}</span>
      </div>
      <p className="mb-2 text-[12px] text-ink-3">Periksa sebelum barang dikirim. Centang yang sudah sesuai ({done}/{QC_DEFAULT.length}).</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {QC_DEFAULT.map((l) => (
          <label key={l} className="flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-[12.5px]">
            <input type="checkbox" checked={!!checks[l]} onChange={(e) => setChecks((c) => ({ ...c, [l]: e.target.checked }))} className="h-4 w-4 accent-[#2bb6a3]" />
            <span className={checks[l] ? "text-ink" : "text-ink-2"}>{l}</span>
          </label>
        ))}
      </div>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Catatan QC (opsional)…" className="mt-2.5 w-full rounded-lg border border-[#d7dce3] px-3 py-2 text-[13px] outline-none focus:border-[#2bb6a3]" />
      {msg && <div className="mt-2 text-[12px] font-semibold text-ink-2">{msg}</div>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={() => save("lolos")} disabled={pending} className="btn btn-teal text-[12.5px]">{pending ? "Menyimpan…" : "✅ Tandai Lolos QC"}</button>
        <button type="button" onClick={() => save("revisi")} disabled={pending} className="btn text-[12.5px]">⚠️ Perlu Revisi</button>
        <button type="button" onClick={() => save()} disabled={pending} className="btn text-[12.5px]">💾 Simpan</button>
      </div>
    </div>
  );
}
