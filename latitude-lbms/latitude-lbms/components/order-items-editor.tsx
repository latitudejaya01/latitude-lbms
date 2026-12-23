"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveOrderItems } from "@/app/(app)/orders/actions";
import { rp } from "@/lib/format";

type Row = { product: string; qty: string; harga: string };

export function OrderItemsEditor({
  orderId,
  initial,
  canManage,
}: {
  orderId: string;
  initial: { product_name: string; qty: number; unit_price: number }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>(
    initial.length
      ? initial.map((it) => ({ product: it.product_name, qty: String(it.qty), harga: String(it.unit_price) }))
      : [{ product: "", qty: "", harga: "" }]
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const total = rows.reduce((a, r) => a + (Number(r.qty) || 0) * (Number(r.harga) || 0), 0);
  const totalQty = rows.reduce((a, r) => a + (Number(r.qty) || 0), 0);

  function set(i: number, k: keyof Row, v: string) {
    setRows((p) => p.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));
  }
  function addRow() {
    setRows((p) => [...p, { product: "", qty: "", harga: "" }]);
  }
  function delRow(i: number) {
    setRows((p) => (p.length === 1 ? p : p.filter((_, idx) => idx !== i)));
  }

  function reset() {
    setRows(initial.length ? initial.map((it) => ({ product: it.product_name, qty: String(it.qty), harga: String(it.unit_price) })) : [{ product: "", qty: "", harga: "" }]);
    setErr(null); setOkMsg(null);
  }

  async function save() {
    setErr(null); setOkMsg(null); setBusy(true);
    const res = await saveOrderItems(
      orderId,
      rows.map((r) => ({ product: r.product, qty: Number(r.qty) || 0, harga: Number(r.harga) || 0 }))
    );
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setOkMsg(`Tersimpan. Total baru: ${rp(res?.total ?? total)}`);
    router.refresh();
  }

  if (!canManage) return null;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[14px] font-extrabold">Ubah Item &amp; Total</h3>
          <p className="text-[12px] text-ink-3">Tambah/kurangi item atau ubah qty &amp; harga — total order ikut ter-update otomatis.</p>
        </div>
        <button onClick={() => { setOpen((o) => !o); reset(); }} className="shrink-0 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-[12px] font-bold text-ink-2 hover:bg-[var(--subtle)]">
          {open ? "Tutup" : "✏️ Edit"}
        </button>
      </div>

      {open && (
        <div className="mt-4">
          <div className="hidden grid-cols-[1fr_72px_120px_120px_32px] gap-2 px-1 pb-1 text-[11px] font-bold uppercase text-ink-3 sm:grid">
            <span>Produk</span><span className="text-right">Qty</span><span className="text-right">Harga/pcs</span><span className="text-right">Jumlah</span><span></span>
          </div>
          <div className="space-y-2">
            {rows.map((r, i) => {
              const line = (Number(r.qty) || 0) * (Number(r.harga) || 0);
              return (
                <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_72px_120px_120px_32px] sm:items-center">
                  <input value={r.product} onChange={(e) => set(i, "product", e.target.value)} placeholder="Nama produk" className="input col-span-2 !py-2 text-[13px] sm:col-span-1" />
                  <input value={r.qty} onChange={(e) => set(i, "qty", e.target.value)} placeholder="Qty" inputMode="numeric" className="input !py-2 text-right text-[13px]" />
                  <input value={r.harga} onChange={(e) => set(i, "harga", e.target.value)} placeholder="Harga" inputMode="numeric" className="input !py-2 text-right text-[13px]" />
                  <div className="flex items-center justify-end px-1 text-[13px] font-bold">{line ? rp(line) : "—"}</div>
                  <button onClick={() => delRow(i)} title="Hapus baris" className="justify-self-end text-ink-3 hover:text-[#a5292f]">✕</button>
                </div>
              );
            })}
          </div>

          <button onClick={addRow} className="mt-3 rounded-lg border border-dashed border-[var(--border-strong)] px-3 py-1.5 text-[12px] font-bold text-teal-2 hover:bg-[var(--subtle)]">+ Tambah item</button>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
            <span className="text-[13px] font-bold text-ink-2">Total baru <span className="ml-1 rounded bg-[var(--subtle)] px-2 py-0.5 text-[12px] text-ink-2">{totalQty} pcs</span></span>
            <span className="text-[18px] font-extrabold">{rp(total)}</span>
          </div>

          {err && <div className="mt-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
          {okMsg && <div className="mt-3 rounded-[10px] bg-[#e5f5ec] px-3 py-2 text-[12.5px] font-semibold text-[#167a42]">{okMsg}</div>}

          <div className="mt-3 flex gap-2">
            <button onClick={save} disabled={busy} className="rounded-xl bg-[#2bb6a3] px-5 py-2.5 text-[13.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan Perubahan"}</button>
            <button onClick={() => { setOpen(false); reset(); }} className="rounded-xl px-4 py-2.5 text-[13.5px] font-bold text-ink-2 hover:bg-[var(--subtle)]">Batal</button>
          </div>
          <p className="mt-2 text-[11px] text-ink-3">Catatan: diskon &amp; PPN diatur terpisah di bagian Invoice. Mengubah item tidak menghapus pembayaran yang sudah dicatat.</p>
        </div>
      )}
    </div>
  );
}
