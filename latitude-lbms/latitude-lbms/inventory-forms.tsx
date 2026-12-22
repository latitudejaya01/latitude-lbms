"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addMaterial, addStockMovement } from "@/app/(app)/inventory/actions";

type Mat = { id: string; nama: string; unit: string };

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

export function AddMaterial() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addMaterial(fd);
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }
  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>+ Tambah Bahan</button>
      {open && (
        <Modal title="Tambah Bahan Baku" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit}>
            <div className="grid grid-cols-2 gap-3.5 p-5">
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Nama Bahan</label>
                <input name="nama" required className="input" placeholder="Kain American Drill" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Kategori</label>
                <select name="kategori" className="input">
                  <option value="kain">Kain</option>
                  <option value="benang">Benang</option>
                  <option value="bordir">Bordir</option>
                  <option value="aksesori">Aksesori</option>
                  <option value="sablon">Sablon</option>
                  <option value="packaging">Packaging</option>
                  <option value="barang_jadi">Barang Jadi</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Satuan</label>
                <input name="unit" className="input" defaultValue="meter" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Harga Beli (Rp)</label>
                <input name="purchase_price" type="number" className="input" defaultValue={0} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Stok Awal</label>
                <input name="qty_on_hand" type="number" className="input" defaultValue={0} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Stok Minimum</label>
                <input name="min_stock" type="number" className="input" defaultValue={0} />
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

export function AddStock({ materials }: { materials: Mat[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addStockMovement(fd);
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }
  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)} disabled={materials.length === 0}>+ Mutasi Stok</button>
      {open && (
        <Modal title="Catat Mutasi Stok" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit}>
            <div className="grid grid-cols-2 gap-3.5 p-5">
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Bahan</label>
                <select name="material_id" required className="input">
                  {materials.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Jenis</label>
                <select name="type" className="input">
                  <option value="masuk">Masuk</option>
                  <option value="keluar">Keluar</option>
                  <option value="adjustment">Penyesuaian</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Jumlah</label>
                <input name="qty" type="number" min="1" required className="input" />
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Catatan</label>
                <input name="notes" className="input" placeholder="mis. pembelian / dipakai WO-xxxx" />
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
