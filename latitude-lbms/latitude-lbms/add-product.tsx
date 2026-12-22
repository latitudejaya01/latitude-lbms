"use client";

import { useState, useTransition } from "react";
import { addProduct, deleteProduct } from "@/app/(app)/products/actions";

export function AddProduct() {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addProduct(fd);
      if (res?.error) setErr(res.error);
      else setOpen(false);
    });
  }

  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)}>+ Tambah Produk</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[460px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Tambah Produk</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="space-y-3.5 p-5">
              <div className="flex flex-col gap-1.5">
                <label className="label">Nama Produk</label>
                <input name="nama" required className="input" placeholder="PDH Lengan Panjang" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="label">Kategori</label>
                  <input name="kategori" className="input" placeholder="atasan / jaket" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">SKU (opsional)</label>
                  <input name="sku" className="input" placeholder="PDH-LP" />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Harga Acuan / pcs (Rp)</label>
                <input name="base_price" type="number" min="0" className="input" placeholder="150000" />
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

export function DeleteProduct({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="btn !border-[#f0c4c6] !py-1.5 !text-[#a5292f] text-[12px] disabled:opacity-60"
      disabled={pending}
      onClick={() => {
        if (confirm("Hapus produk ini dari katalog?")) start(() => deleteProduct(id).then(() => {}));
      }}
    >
      Hapus
    </button>
  );
}
