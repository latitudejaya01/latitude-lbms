"use client";

import { useState, useTransition } from "react";
import { saveOrderAddons } from "@/app/(app)/orders/actions";

type Row = { product_ref: string; label: string; qty: number; harga: number };

export function OrderAddonsEditor({
  orderId,
  products,
  initial,
}: {
  orderId: string;
  products: string[];
  initial: Row[];
}) {
  const [rows, setRows] = useState<Row[]>(initial.length ? initial : []);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function add() {
    setRows((r) => [...r, { product_ref: products[0] ?? "", label: "", qty: 1, harga: 0 }]);
    setMsg(null);
  }
  function update(i: number, patch: Partial<Row>) {
    setRows((r) => r.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
    setMsg(null);
  }
  function remove(i: number) {
    setRows((r) => r.filter((_, idx) => idx !== i));
    setMsg(null);
  }

  const totalAddon = rows.reduce((a, r) => a + Math.max(0, r.qty) * Math.max(0, r.harga), 0);

  function save() {
    setErr(null);
    setMsg(null);
    start(async () => {
      const res = await saveOrderAddons(orderId, rows.filter((r) => r.label.trim()));
      if (res?.error) setErr(res.error);
      else setMsg("Tersimpan ✓ — total order diperbarui");
    });
  }

  return (
    <div className="card p-[18px]">
      <h3 className="mb-1 text-[14.5px] font-extrabold">Biaya Tambahan (Add-on)</h3>
      <p className="mb-3 text-[11.5px] text-ink-3">
        Tambahan biaya pada sebuah produk — mis. <b>lengan panjang</b>, <b>oversize XXXL/4XL</b>, bordir ekstra, dll.
        Bukan produk terpisah: ikut menambah total & tampil di invoice dan WO.
      </p>

      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="rounded-xl border border-[var(--border)] p-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.1fr_1.4fr_0.6fr_1fr_auto] sm:items-end">
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Untuk produk</label>
                {products.length > 0 ? (
                  <select className="input" value={r.product_ref} onChange={(e) => update(i, { product_ref: e.target.value })}>
                    {products.map((p) => <option key={p} value={p}>{p}</option>)}
                    <option value="">(umum)</option>
                  </select>
                ) : (
                  <input className="input" value={r.product_ref} onChange={(e) => update(i, { product_ref: e.target.value })} placeholder="produk" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Keterangan</label>
                <input className="input" value={r.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="mis. Lengan panjang" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Qty</label>
                <input className="input" type="number" min={1} value={r.qty} onChange={(e) => update(i, { qty: Math.max(1, Number(e.target.value) || 1) })} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold uppercase tracking-wide text-ink-3">Harga/pcs</label>
                <input className="input" type="number" min={0} value={r.harga} onChange={(e) => update(i, { harga: Math.max(0, Number(e.target.value) || 0) })} />
              </div>
              <button onClick={() => remove(i)} type="button" className="btn h-[42px] px-3 text-[#a5292f]" title="Hapus baris">✕</button>
            </div>
            <div className="mt-1.5 text-right text-[11.5px] text-ink-3">Subtotal: Rp {(Math.max(0, r.qty) * Math.max(0, r.harga)).toLocaleString("id-ID")}</div>
          </div>
        ))}
        {rows.length === 0 && <div className="rounded-xl border border-dashed border-[var(--border)] px-3 py-5 text-center text-[12px] text-ink-3">Belum ada biaya tambahan.</div>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button onClick={add} type="button" className="btn">+ Tambah baris</button>
        <div className="text-[13px] font-bold">Total add-on: <span className="text-teal-2">Rp {totalAddon.toLocaleString("id-ID")}</span></div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button onClick={save} disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "Menyimpan…" : "Simpan"}</button>
        {msg && <span className="text-[12px] font-semibold text-teal-2">{msg}</span>}
        {err && <span className="text-[12px] font-semibold text-[#a5292f]">{err}</span>}
      </div>
    </div>
  );
}
