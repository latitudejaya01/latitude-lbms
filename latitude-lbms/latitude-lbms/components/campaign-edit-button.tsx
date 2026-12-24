"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCampaign } from "@/app/(app)/marketing/actions";

type C = { id: string; nama: string; channel?: string | null; budget?: number | null; status?: string | null; start_date?: string | null; end_date?: string | null };

export function CampaignEditButton({ c }: { c: C }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await updateCampaign(c.id, fd);
      if ((res as any)?.error) setErr((res as any).error);
      else { setOpen(false); router.refresh(); }
    });
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="mr-2 text-[11.5px] font-semibold text-ink-2 hover:underline">Edit</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[460px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Edit Kampanye</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="space-y-3.5 p-5">
              <div className="flex flex-col gap-1.5"><label className="label">Nama kampanye</label><input name="nama" required className="input" defaultValue={c.nama} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5"><label className="label">Channel</label><input name="channel" className="input" defaultValue={c.channel ?? ""} placeholder="IG, WA, dll" /></div>
                <div className="flex flex-col gap-1.5"><label className="label">Budget (Rp)</label><input name="budget" type="number" className="input" defaultValue={c.budget ?? 0} /></div>
              </div>
              <div className="flex flex-col gap-1.5"><label className="label">Status</label>
                <select name="status" className="input" defaultValue={c.status ?? "berjalan"}>
                  <option value="berjalan">Berjalan</option>
                  <option value="selesai">Selesai</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5"><label className="label">Mulai</label><input name="start_date" type="date" className="input" defaultValue={(c.start_date || "").slice(0, 10)} /></div>
                <div className="flex flex-col gap-1.5"><label className="label">Selesai</label><input name="end_date" type="date" className="input" defaultValue={(c.end_date || "").slice(0, 10)} /></div>
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "Menyimpan…" : "Simpan"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
