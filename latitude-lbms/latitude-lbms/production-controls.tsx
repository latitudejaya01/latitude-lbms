"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createJob, updateJob } from "@/app/(app)/production/actions";

export function CreateJobButton({ orderId, deadline }: { orderId: string; deadline: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      className="btn btn-teal !py-1.5 text-[12.5px] disabled:opacity-60"
      disabled={pending}
      onClick={() => start(async () => { await createJob(orderId, deadline); router.refresh(); })}
    >
      + Buat Job Produksi
    </button>
  );
}

type Job = {
  id: string;
  progress_pct: number;
  status: string;
  qc: string;
  current_stage: string | null;
  kendala: string | null;
};

export function JobEditor({ job }: { job: Job }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => { await updateJob(job.id, fd); setOpen(false); router.refresh(); });
  }

  if (!open) {
    return (
      <button className="btn !py-1.5 text-[12.5px]" onClick={() => setOpen(true)}>
        Update
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col">
        <label className="text-[10px] font-bold text-ink-3">Progres %</label>
        <input name="progress_pct" type="number" min="0" max="100" defaultValue={job.progress_pct} className="input !w-20 !py-1.5" />
      </div>
      <div className="flex flex-col">
        <label className="text-[10px] font-bold text-ink-3">Status</label>
        <select name="status" defaultValue={job.status} className="input !w-32 !py-1.5">
          <option value="antrian">Antrian</option>
          <option value="berjalan">Berjalan</option>
          <option value="qc">QC</option>
          <option value="selesai">Selesai</option>
          <option value="tertunda">Tertunda</option>
        </select>
      </div>
      <div className="flex flex-col">
        <label className="text-[10px] font-bold text-ink-3">QC</label>
        <select name="qc" defaultValue={job.qc} className="input !w-28 !py-1.5">
          <option value="belum">Belum</option>
          <option value="proses">Proses</option>
          <option value="lolos">Lolos</option>
          <option value="revisi">Revisi</option>
          <option value="gagal">Gagal</option>
        </select>
      </div>
      <div className="flex flex-col">
        <label className="text-[10px] font-bold text-ink-3">Tahap</label>
        <input name="current_stage" defaultValue={job.current_stage ?? ""} placeholder="mis. Jahit" className="input !w-36 !py-1.5" />
      </div>
      <div className="flex flex-col">
        <label className="text-[10px] font-bold text-ink-3">Kendala</label>
        <input name="kendala" defaultValue={job.kendala ?? ""} placeholder="-" className="input !w-40 !py-1.5" />
      </div>
      <button type="submit" disabled={pending} className="btn btn-teal !py-1.5 text-[12.5px] disabled:opacity-60">
        {pending ? "…" : "Simpan"}
      </button>
      <button type="button" className="btn !py-1.5 text-[12.5px]" onClick={() => setOpen(false)}>
        Batal
      </button>
    </form>
  );
}
