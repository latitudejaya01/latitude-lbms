"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addQuotation, deleteQuotation, convertQuotationToOrder } from "@/app/(app)/quotations/actions";
import { rp } from "@/lib/format";

export type QuotationRow = { id: string; no: string | null; nama: string; instansi: string | null; total: number; status: string; valid_until: string | null; order_id: string | null };
type Item = { produk: string; qty: string; harga: string };

const STATUS: Record<string, { t: string; c: string }> = {
  draft: { t: "Draft", c: "bg-[#eef1f6] text-ink-2" },
  terkirim: { t: "Terkirim", c: "bg-[#e7f0fc] text-[#235aa8]" },
  disetujui: { t: "Disetujui", c: "bg-[#e5f5ec] text-[#167a42]" },
  ditolak: { t: "Ditolak", c: "bg-[#fdecee] text-[#a5292f]" },
};

export function QuotationsManager({ rows }: { rows: QuotationRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [nama, setNama] = useState(""); const [instansi, setInstansi] = useState(""); const [wa, setWa] = useState("");
  const [validUntil, setValidUntil] = useState(""); const [catatan, setCatatan] = useState("");
  const [items, setItems] = useState<Item[]>([{ produk: "", qty: "", harga: "" }]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  const total = items.reduce((a, it) => a + (Number(it.qty) || 0) * (Number(it.harga) || 0), 0);
  const setItem = (i: number, k: keyof Item, v: string) => setItems((p) => p.map((r, idx) => idx === i ? { ...r, [k]: v } : r));

  async function submit() {
    setErr(null); setBusy(true);
    const res = await addQuotation({ nama, instansi, whatsapp: wa, catatan, valid_until: validUntil, items: items.map((it) => ({ produk: it.produk, qty: Number(it.qty) || 0, harga: Number(it.harga) || 0 })) });
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setOpen(false); setNama(""); setInstansi(""); setWa(""); setValidUntil(""); setCatatan(""); setItems([{ produk: "", qty: "", harga: "" }]);
    router.refresh();
  }
  async function jadikanOrder(id: string) {
    if (!confirm("Jadikan penawaran ini sebagai order?")) return;
    const res = await convertQuotationToOrder(id);
    if (res?.error) { alert(res.error); return; }
    if (res?.orderId) router.push(`/orders/${res.orderId}`); else router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-[13px] text-ink-2">{rows.length} penawaran</div>
        <button className="btn" onClick={() => setOpen((o) => !o)}>{open ? "Tutup" : "+ Buat Penawaran"}</button>
      </div>
      {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

      {open && (
        <div className="card mb-4 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama customer *" className="input !py-2 text-[13px]" />
            <input value={instansi} onChange={(e) => setInstansi(e.target.value)} placeholder="Instansi" className="input !py-2 text-[13px]" />
            <input value={wa} onChange={(e) => setWa(e.target.value)} placeholder="WhatsApp" className="input !py-2 text-[13px]" />
            <div><label className="text-[11px] font-bold text-ink-3">Berlaku sampai</label><input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="input !py-2 text-[13px]" /></div>
          </div>
          <div className="mt-3 space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_70px_110px_28px] sm:items-center">
                <input value={it.produk} onChange={(e) => setItem(i, "produk", e.target.value)} placeholder="Produk" className="input col-span-2 !py-2 text-[13px] sm:col-span-1" />
                <input value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} placeholder="Qty" inputMode="numeric" className="input !py-2 text-right text-[13px]" />
                <input value={it.harga} onChange={(e) => setItem(i, "harga", e.target.value)} placeholder="Harga/pcs" inputMode="numeric" className="input !py-2 text-right text-[13px]" />
                <button onClick={() => setItems((p) => p.length === 1 ? p : p.filter((_, idx) => idx !== i))} className="justify-self-end text-ink-3 hover:text-[#a5292f]">✕</button>
              </div>
            ))}
          </div>
          <button onClick={() => setItems((p) => [...p, { produk: "", qty: "", harga: "" }])} className="mt-2 rounded-lg border border-dashed border-[var(--border-strong)] px-3 py-1.5 text-[12px] font-bold text-teal-2">+ Tambah item</button>
          <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={2} placeholder="Catatan (bahan, syarat, dll)" className="input mt-3 w-full !py-2 text-[13px]" />
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
            <span className="text-[18px] font-extrabold">Total: {rp(total)}</span>
            <button onClick={submit} disabled={busy} className="rounded-xl bg-[#2bb6a3] px-5 py-2.5 text-[13.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan Penawaran"}</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <table className="w-full text-[13px]">
          <thead><tr className="bg-navy text-left text-[11px] uppercase text-white">
            <th className="px-[14px] py-3">No</th><th className="px-[14px] py-3">Customer</th><th className="px-[14px] py-3 text-right">Total</th><th className="px-[14px] py-3">Status</th><th className="px-[14px] py-3 text-right">Aksi</th>
          </tr></thead>
          <tbody>
            {rows.map((q) => { const s = STATUS[q.status] ?? { t: q.status, c: "bg-[#eef1f6]" }; return (
              <tr key={q.id} className="border-t border-[var(--border)]">
                <td className="px-[14px] py-3 font-bold">{q.no}</td>
                <td className="px-[14px] py-3"><div className="font-semibold">{q.nama}</div><div className="text-[11.5px] text-ink-3">{q.instansi}</div></td>
                <td className="px-[14px] py-3 text-right font-bold">{rp(q.total)}</td>
                <td className="px-[14px] py-3"><span className={"rounded-md px-2 py-0.5 text-[11.5px] font-bold " + s.c}>{s.t}</span></td>
                <td className="px-[14px] py-3 text-right">
                  <Link href={`/print/penawaran/${q.id}`} target="_blank" className="mr-2 text-[12px] font-bold text-teal-2 hover:underline">⎙ Cetak</Link>
                  {!q.order_id && <button onClick={() => jadikanOrder(q.id)} className="mr-2 text-[12px] font-bold text-[#167a42] hover:underline">→ Jadikan Order</button>}
                  {q.order_id && <Link href={`/orders/${q.order_id}`} className="mr-2 text-[12px] font-bold text-[#235aa8] hover:underline">Lihat Order</Link>}
                  <button onClick={async () => { if (confirm("Hapus penawaran?")) { await deleteQuotation(q.id); router.refresh(); } }} className="text-[12px] text-ink-3 hover:text-[#a5292f] hover:underline">Hapus</button>
                </td>
              </tr>
            ); })}
            {rows.length === 0 && <tr><td colSpan={5} className="px-[14px] py-10 text-center text-ink-3">Belum ada penawaran. Klik "Buat Penawaran".</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
