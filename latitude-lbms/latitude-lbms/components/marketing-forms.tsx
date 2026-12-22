"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addProspect, updateProspectStatus, addCampaign } from "@/app/(app)/marketing/actions";

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-[480px] rounded-2xl bg-[var(--elev)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h3 className="text-[16px] font-extrabold">{title}</h3>
          <button type="button" onClick={onClose} className="text-ink-3">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AddProspect() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addProspect(fd);
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }
  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)}>+ Tambah Prospek</button>
      {open && (
        <Modal title="Tambah Prospek" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit}>
            <div className="grid grid-cols-2 gap-3.5 p-5">
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Nama Prospek</label>
                <input name="nama" required className="input" placeholder="BEM / organisasi / perusahaan" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Tipe</label>
                <select name="tipe" className="input">
                  <option value="kampus">Kampus</option>
                  <option value="organisasi">Organisasi</option>
                  <option value="perusahaan">Perusahaan</option>
                  <option value="komunitas">Komunitas</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Kontak</label>
                <input name="kontak" className="input" placeholder="08xx" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Status</label>
                <select name="status" className="input">
                  <option value="baru">Baru</option>
                  <option value="pendekatan">Pendekatan</option>
                  <option value="tertarik">Tertarik</option>
                  <option value="negosiasi">Negosiasi</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Follow-up</label>
                <input name="next_followup" type="date" className="input" />
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "…" : "Simpan"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export function AddCampaign() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addCampaign(fd);
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }
  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>+ Kampanye</button>
      {open && (
        <Modal title="Tambah Kampanye" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit}>
            <div className="grid grid-cols-2 gap-3.5 p-5">
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Nama Kampanye</label>
                <input name="nama" required className="input" />
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Channel</label>
                <input name="channel" className="input" placeholder="Instagram + WA Broadcast" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Budget (Rp)</label>
                <input name="budget" type="number" className="input" defaultValue={0} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Status</label>
                <select name="status" className="input">
                  <option value="draft">Draft</option>
                  <option value="berjalan">Berjalan</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Mulai</label>
                <input name="start_date" type="date" className="input" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Selesai</label>
                <input name="end_date" type="date" className="input" />
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "…" : "Simpan"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export function ProspectStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      className="input !w-32 !py-1"
      onChange={(e) => start(async () => { await updateProspectStatus(id, e.target.value); router.refresh(); })}
    >
      <option value="baru">Baru</option>
      <option value="pendekatan">Pendekatan</option>
      <option value="tertarik">Tertarik</option>
      <option value="negosiasi">Negosiasi</option>
      <option value="deal">Deal</option>
      <option value="batal">Batal</option>
    </select>
  );
}
