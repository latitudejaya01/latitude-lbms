"use client";

import { useState, useTransition } from "react";
import { addOrder } from "@/app/(app)/orders/actions";

const PRODUK_OPTS = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi"];

type Opt = { id: string; label: string };
type Prod = { id: string; nama: string; base_price: number };

export function AddOrder({ customers, products = [] }: { customers: Opt[]; products?: Prod[] }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [produk, setProduk] = useState("");
  const [harga, setHarga] = useState("");
  const [pending, start] = useTransition();

  function pickProduct(id: string) {
    const p = products.find((x) => x.id === id);
    if (p) {
      setProduk(p.nama);
      if (p.base_price) setHarga(String(p.base_price));
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addOrder(fd);
      if (res?.error) setErr(res.error);
      else {
        setDone(res?.work_order_no ?? null);
        setOpen(false);
      }
    });
  }

  return (
    <>
      <button
        className="btn btn-teal"
        onClick={() => {
          setDone(null);
          setProduk("");
          setHarga("");
          setErr(null);
          setOpen(true);
        }}
        disabled={customers.length === 0}
        title={customers.length === 0 ? "Tambahkan customer dulu" : ""}
      >
        + Order Baru
      </button>

      {done && (
        <div className="mt-3 rounded-[10px] bg-[#e5f5ec] px-3 py-2 text-[13px] font-semibold text-[#167a42]">
          ✓ Order <b>{done}</b> dibuat. Nomor WO, invoice &amp; piutang terbentuk otomatis.
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <form onSubmit={onSubmit} className="w-full max-w-[560px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Buat Order Baru</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">
                ✕
              </button>
            </div>
            <div className="p-5">
              <div className="mb-4 rounded-[10px] bg-[#e7f0fc] px-3 py-2 text-[12.5px] text-[#235aa8]">
                Nomor Work Order, invoice &amp; piutang akan dibuat otomatis oleh sistem.
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="label">Pelanggan</label>
                  <select name="customer_id" required className="input">
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                {products.length > 0 && (
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="label">Pilih dari Katalog (opsional)</label>
                    <select className="input" defaultValue="" onChange={(e) => pickProduct(e.target.value)}>
                      <option value="">— pilih produk —</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama}{p.base_price ? ` — Rp ${p.base_price.toLocaleString("id-ID")}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="label">Produk</label>
                  <input name="product" className="input" placeholder="PDH, Jersey…" autoComplete="off" list="order-produk-opts" value={produk} onChange={(e) => setProduk(e.target.value)} />
                  <datalist id="order-produk-opts">
                    {PRODUK_OPTS.map((o) => <option key={o} value={o} />)}
                  </datalist>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">Deadline</label>
                  <input name="deadline" type="date" className="input" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">Jumlah (pcs)</label>
                  <input name="qty" type="number" min="1" required className="input" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="label">Harga / pcs (Rp)</label>
                  <input name="harga" type="number" min="0" required className="input" value={harga} onChange={(e) => setHarga(e.target.value)} />
                </div>
              </div>
            </div>
            {err && (
              <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">
                {err}
              </div>
            )}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>
                Batal
              </button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">
                {pending ? "Menyimpan…" : "Simpan Order"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
