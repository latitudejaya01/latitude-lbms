"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { addVendor, updateVendor, deleteVendor, addVendorPayment } from "@/app/(app)/vendors/actions";
import { rp } from "@/lib/format";

export type VendorRow = {
  id: string; nama: string; whatsapp: string | null; spesialisasi: string | null; kota: string | null; catatan?: string | null; totalPaid: number; jobs: number;
};

export function VendorsManager({ vendors }: { vendors: VendorRow[] }) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [editFor, setEditFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submitEdit(e: React.FormEvent<HTMLFormElement>, vendorId: string) {
    e.preventDefault(); setErr(null); setBusy(true);
    const res = await updateVendor(vendorId, new FormData(e.currentTarget));
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setEditFor(null); router.refresh();
  }

  async function submitAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(null); setBusy(true);
    const res = await addVendor(new FormData(e.currentTarget));
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setAddOpen(false); router.refresh();
  }
  async function submitPay(e: React.FormEvent<HTMLFormElement>, vendorId: string) {
    e.preventDefault(); setErr(null); setBusy(true);
    const fd = new FormData(e.currentTarget); fd.set("vendor_id", vendorId);
    const res = await addVendorPayment(fd);
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setPayFor(null); router.refresh();
  }
  async function remove(id: string, nama: string) {
    if (!confirm(`Hapus vendor "${nama}"? Riwayat pembayarannya ikut terhapus.`)) return;
    setBusy(true); await deleteVendor(id); setBusy(false); router.refresh();
  }

  const totalSemua = vendors.reduce((a, v) => a + v.totalPaid, 0);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-[13px] text-ink-2">{vendors.length} vendor · total dibayar <b>{rp(totalSemua)}</b></div>
        <button className="btn" onClick={() => setAddOpen((o) => !o)}>{addOpen ? "Tutup" : "+ Tambah Vendor"}</button>
      </div>

      {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

      {addOpen && (
        <form onSubmit={submitAdd} className="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          <input name="nama" placeholder="Nama vendor/penjahit *" className="input !py-2 text-[13px]" required />
          <input name="whatsapp" placeholder="WhatsApp (08xx)" className="input !py-2 text-[13px]" />
          <input name="spesialisasi" placeholder="Spesialisasi (jersey, bordir, sablon…)" className="input !py-2 text-[13px]" />
          <input name="kota" placeholder="Kota" className="input !py-2 text-[13px]" />
          <textarea name="catatan" placeholder="Catatan (opsional)" rows={2} className="input !py-2 text-[13px] sm:col-span-2" />
          <div className="sm:col-span-2"><button disabled={busy} className="rounded-xl bg-[#2bb6a3] px-5 py-2.5 text-[13.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan Vendor"}</button></div>
        </form>
      )}

      <div className="card overflow-hidden p-0">
        <table className="w-full text-[13px]">
          <thead><tr className="bg-navy text-left text-[11px] uppercase text-white">
            <th className="px-[14px] py-3">Vendor</th><th className="px-[14px] py-3">Spesialisasi</th>
            <th className="px-[14px] py-3">Order</th><th className="px-[14px] py-3 text-right">Total Dibayar</th><th className="px-[14px] py-3"></th>
          </tr></thead>
          <tbody>
            {vendors.map((v) => (
              <Fragment key={v.id}>
                <tr className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-3">
                    <div className="font-bold">{v.nama}</div>
                    <div className="text-[11.5px] text-ink-3">{[v.kota, v.whatsapp].filter(Boolean).join(" · ") || "—"}</div>
                  </td>
                  <td className="px-[14px] py-3">{v.spesialisasi || "—"}</td>
                  <td className="px-[14px] py-3">{v.jobs}</td>
                  <td className="px-[14px] py-3 text-right font-bold">{rp(v.totalPaid)}</td>
                  <td className="px-[14px] py-3 text-right">
                    <button onClick={() => setPayFor(payFor === v.id ? null : v.id)} className="mr-2 text-[12px] font-bold text-teal-2 hover:underline">Catat bayar</button>
                    {v.whatsapp && <a href={`https://wa.me/${v.whatsapp.replace(/[^0-9]/g, "").replace(/^0/, "62")}`} target="_blank" rel="noreferrer" className="mr-2 text-[12px] font-bold text-[#1f9d55] hover:underline">WA</a>}
                    <button onClick={() => { setEditFor(editFor === v.id ? null : v.id); setPayFor(null); }} className="mr-2 text-[12px] font-bold text-ink-2 hover:underline">Edit</button>
                    <button onClick={() => remove(v.id, v.nama)} className="text-[12px] text-ink-3 hover:text-[#a5292f] hover:underline">Hapus</button>
                  </td>
                </tr>
                {editFor === v.id && (
                  <tr className="border-t border-[var(--border)] bg-[var(--subtle)]">
                    <td colSpan={5} className="px-[14px] py-3">
                      <form onSubmit={(e) => submitEdit(e, v.id)} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input name="nama" defaultValue={v.nama} placeholder="Nama vendor *" className="input !py-2 text-[13px]" required />
                        <input name="whatsapp" defaultValue={v.whatsapp ?? ""} placeholder="WhatsApp (08xx)" className="input !py-2 text-[13px]" />
                        <input name="spesialisasi" defaultValue={v.spesialisasi ?? ""} placeholder="Spesialisasi" className="input !py-2 text-[13px]" />
                        <input name="kota" defaultValue={v.kota ?? ""} placeholder="Kota" className="input !py-2 text-[13px]" />
                        <textarea name="catatan" defaultValue={v.catatan ?? ""} placeholder="Catatan" rows={2} className="input !py-2 text-[13px] sm:col-span-2" />
                        <div className="flex gap-2 sm:col-span-2">
                          <button disabled={busy} className="rounded-lg bg-[#2bb6a3] px-4 py-2 text-[12.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan Perubahan"}</button>
                          <button type="button" onClick={() => setEditFor(null)} className="btn text-[12.5px]">Batal</button>
                        </div>
                      </form>
                    </td>
                  </tr>
                )}
                {payFor === v.id && (
                  <tr className="border-t border-[var(--border)] bg-[var(--subtle)]">
                    <td colSpan={5} className="px-[14px] py-3">
                      <form onSubmit={(e) => submitPay(e, v.id)} className="flex flex-wrap items-end gap-2">
                        <div><label className="block text-[11px] font-bold text-ink-3">Jumlah (Rp)</label><input name="amount" type="number" placeholder="0" className="input !py-2 text-[13px]" required /></div>
                        <div><label className="block text-[11px] font-bold text-ink-3">Tanggal</label><input name="paid_at" type="date" className="input !py-2 text-[13px]" /></div>
                        <div className="flex-1"><label className="block text-[11px] font-bold text-ink-3">Catatan</label><input name="note" placeholder="mis. jahit WO-xxxx" className="input w-full !py-2 text-[13px]" /></div>
                        <button disabled={busy} className="rounded-lg bg-[#2bb6a3] px-4 py-2 text-[12.5px] font-extrabold text-[#06201c] disabled:opacity-60">Simpan</button>
                      </form>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {vendors.length === 0 && <tr><td colSpan={5} className="px-[14px] py-10 text-center text-ink-3">Belum ada vendor. Tambahkan di atas.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
