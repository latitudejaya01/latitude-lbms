"use client";

import { useState, useTransition } from "react";
import { addOrder } from "@/app/(app)/orders/actions";

const PRODUK_OPTS = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi"];

type Opt = { id: string; label: string };
type Prod = { id: string; nama: string; base_price: number };
type Item = { product: string; qty: string; harga: string };

const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export function AddOrder({ customers, products = [] }: { customers: Opt[]; products?: Prod[] }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [items, setItems] = useState<Item[]>([{ product: "", qty: "", harga: "" }]);
  const [pending, start] = useTransition();

  function reset() {
    setErr(null);
    setCustomerId(customers[0]?.id ?? "");
    setDeadline("");
    setItems([{ product: "", qty: "", harga: "" }]);
  }

  function setItem(i: number, field: keyof Item, val: string) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, [field]: val } : it)));
  }
  function addItem() {
    setItems((prev) => [...prev, { product: "", qty: "", harga: "" }]);
  }
  function removeItem(i: number) {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)));
  }
  function pickCatalog(i: number, id: string) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, product: p.nama, harga: p.base_price ? String(p.base_price) : it.harga } : it)));
  }

  const total = items.reduce((a, it) => a + (Number(it.qty) || 0) * (Number(it.harga) || 0), 0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    const payload = items
      .map((it) => ({ product: it.product.trim(), qty: Number(it.qty) || 0, harga: Number(it.harga) || 0 }))
      .filter((it) => it.qty > 0);
    if (!customerId) { setErr("Pilih pelanggan dulu."); return; }
    if (payload.length === 0) { setErr("Isi minimal 1 item dengan qty > 0."); return; }

    const fd = new FormData();
    fd.set("customer_id", customerId);
    if (deadline) fd.set("deadline", deadline);
    fd.set("items", JSON.stringify(payload));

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
        onClick={() => { setDone(null); reset(); setOpen(true); }}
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
        <div className="modal-overlay fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-3 sm:p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[640px] modal-pop rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Buat Order Baru</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="p-5">
              <div className="mb-4 rounded-[10px] bg-[#e7f0fc] px-3 py-2 text-[12.5px] text-[#235aa8]">
                Nomor Work Order, invoice &amp; piutang akan dibuat otomatis oleh sistem.
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="label">Pelanggan</label>
                  <select name="customer_id" required className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    <option value="" disabled>— pilih pelanggan —</option>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="label">Deadline</label>
                  <input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                </div>
              </div>

              <div className="mt-4 mb-1 flex items-center justify-between">
                <label className="label">Item Produk</label>
                <button type="button" onClick={addItem} className="text-[12px] font-bold text-teal-2 hover:underline">+ Tambah item</button>
              </div>
              <datalist id="order-produk-opts">
                {PRODUK_OPTS.map((o) => <option key={o} value={o} />)}
              </datalist>

              <div className="flex flex-col gap-2">
                {items.map((it, i) => (
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--subtle)] p-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        className="input flex-1 !py-2"
                        placeholder="Produk (PDH, Jersey…)"
                        autoComplete="off"
                        list="order-produk-opts"
                        value={it.product}
                        onChange={(e) => setItem(i, "product", e.target.value)}
                      />
                      {products.length > 0 && (
                        <select className="input !w-auto !py-2 text-[12px]" defaultValue="" onChange={(e) => { pickCatalog(i, e.target.value); e.currentTarget.value = ""; }}>
                          <option value="">katalog</option>
                          {products.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
                        </select>
                      )}
                      {items.length > 1 && (
                        <button type="button" onClick={() => removeItem(i)} title="Hapus item" className="px-1 text-[16px] text-ink-3 hover:text-[#a5292f]">✕</button>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 flex-col">
                        <span className="mb-0.5 text-[10px] font-bold text-ink-3">Qty (pcs)</span>
                        <input type="number" min="1" className="input !py-2" value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} />
                      </div>
                      <div className="flex flex-1 flex-col">
                        <span className="mb-0.5 text-[10px] font-bold text-ink-3">Harga / pcs (Rp)</span>
                        <input type="number" min="0" className="input !py-2" value={it.harga} onChange={(e) => setItem(i, "harga", e.target.value)} />
                      </div>
                      <div className="flex w-[110px] flex-col">
                        <span className="mb-0.5 text-[10px] font-bold text-ink-3">Subtotal</span>
                        <div className="rounded-lg bg-[var(--field)] px-2 py-2 text-right text-[12.5px] font-bold">{rupiah((Number(it.qty) || 0) * (Number(it.harga) || 0))}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-teal/10 px-4 py-2.5">
                <span className="text-[13px] font-bold text-ink-2">Total Order</span>
                <span className="text-[17px] font-extrabold text-teal-2">{rupiah(total)}</span>
              </div>
            </div>

            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "Menyimpan…" : "Simpan Order"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
