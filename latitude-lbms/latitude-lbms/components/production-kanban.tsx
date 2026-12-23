"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateJobStatus } from "@/app/(app)/production/actions";
import { tgl } from "@/lib/format";

export type KanbanJob = {
  id: string;
  status: string;
  progress_pct: number;
  current_stage: string | null;
  kendala: string | null;
  qc: string;
  deadline: string | null;
  wo: string;
  customer: string;
};

const COLUMNS: { key: string; label: string; dot: string }[] = [
  { key: "antrian", label: "Antrian", dot: "bg-[#8a93a6]" },
  { key: "berjalan", label: "Berjalan", dot: "bg-[#2f6fd0]" },
  { key: "qc", label: "Quality Control", dot: "bg-[#c7891a]" },
  { key: "selesai", label: "Selesai", dot: "bg-[#167a42]" },
  { key: "tertunda", label: "Tertunda", dot: "bg-[#cf3b43]" },
];

export function ProductionKanban({ jobs, canManage }: { jobs: KanbanJob[]; canManage: boolean }) {
  const router = useRouter();
  const [items, setItems] = useState(jobs);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [, start] = useTransition();

  function move(id: string, status: string) {
    const job = items.find((j) => j.id === id);
    if (!job || job.status === status) return;
    // optimistik: pindahkan langsung di layar
    setItems((prev) => prev.map((j) => (j.id === id ? { ...j, status, progress_pct: status === "selesai" ? 100 : j.progress_pct } : j)));
    start(async () => {
      const res = await updateJobStatus(id, status);
      if (res?.error) {
        // gagal → kembalikan
        setItems((prev) => prev.map((j) => (j.id === id ? { ...j, status: job.status } : j)));
        alert(res.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {COLUMNS.map((col) => {
        const colJobs = items.filter((j) => j.status === col.key);
        return (
          <div
            key={col.key}
            onDragOver={(e) => { if (canManage && dragId) { e.preventDefault(); setOver(col.key); } }}
            onDragLeave={() => setOver((o) => (o === col.key ? null : o))}
            onDrop={(e) => { e.preventDefault(); if (canManage && dragId) move(dragId, col.key); setDragId(null); setOver(null); }}
            className={
              "w-[230px] flex-none rounded-xl border p-2.5 transition " +
              (over === col.key ? "border-teal bg-teal/5" : "border-[var(--border)] bg-[var(--subtle)]")
            }
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-[12.5px] font-extrabold">
                <span className={"h-2 w-2 rounded-full " + col.dot} /> {col.label}
              </div>
              <span className="text-[11px] font-bold text-ink-3">{colJobs.length}</span>
            </div>

            <div className="flex flex-col gap-2">
              {colJobs.map((j) => (
                <div
                  key={j.id}
                  draggable={canManage}
                  onDragStart={() => setDragId(j.id)}
                  onDragEnd={() => { setDragId(null); setOver(null); }}
                  className={
                    "rounded-lg border border-[var(--border)] bg-[var(--elev)] p-2.5 text-[12px] shadow-sm " +
                    (canManage ? "cursor-grab active:cursor-grabbing" : "") +
                    (dragId === j.id ? " opacity-50" : "")
                  }
                >
                  <div className="font-extrabold text-teal-2">{j.wo}</div>
                  <div className="truncate text-[11.5px] text-ink-2">{j.customer}</div>
                  {j.current_stage && <div className="mt-1 text-[11px] text-ink-3">🧵 {j.current_stage}</div>}
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--track)]">
                      <div className="bar-fill h-full rounded-full bg-teal" style={{ width: `${j.progress_pct}%` }} />
                    </div>
                    <span className="text-[10px] font-bold text-ink-3">{j.progress_pct}%</span>
                  </div>
                  {j.kendala && <div className="mt-1 text-[11px] text-[#a5292f]">⚠ {j.kendala}</div>}
                  <div className="mt-1 text-[10.5px] text-ink-3">Deadline: {tgl(j.deadline)}</div>
                </div>
              ))}
              {colJobs.length === 0 && (
                <div className="rounded-lg border border-dashed border-[var(--border)] py-4 text-center text-[11px] text-ink-3">
                  {canManage ? "Seret kartu ke sini" : "Kosong"}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
