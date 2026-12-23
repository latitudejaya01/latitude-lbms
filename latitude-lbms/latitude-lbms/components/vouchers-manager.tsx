"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addVoucher, deleteVoucher, toggleVoucher } from "@/app/(app)/vouchers/actions";
import { rp } from "@/lib/format";

export type VoucherRow = { id: string; kode: string; tipe: string; nilai: number; aktif: boolean; max_pakai: number | null; terpakai: number; expired: string | null };

export function VouchersManager({ vouchers }: { vouchers: VoucherRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(null); setBusy(true);
    const res = await addVoucher(new FormData(e.currentTarget));
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setOpen(false); router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-[13px] text-ink-2">{vouchers.length} voucher</div>
        <button className="btn" onClick={() => setOpen((o) => !o)}>{open ? "Tutup" : "+ Buat Voucher"}</button>
      </div>
      {err && <div className="mb-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

      {open && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <div className="sm:col-span-1"><label className="label">Kode</label><input name="kode" placeholder="ANGKATAN2026" className="input !py-2 text-[13px] uppercase" required /></div>
          <div><label className="label">Tipe</label><select name="tipe" className="input !py-2 text-[13px]"><option value="nominal">Nominal (Rp)</option><option value="persen">Persen (%)</option></select></div>
          <div><label className="label">Nilai</label><input name="nilai" type="number" placeholder="10000 atau 10" className="input !py-2 text-[13px]" required /></div>
          <div><label className="label">Maks pakai</label><input name="max_pakai" type="number" placeholder="kosong = tanpa batas" className="input !py-2 text-[13px]" /></div>
          <div><label className="label">Kedaluwarsa</label><input name="expired" type="date" className="input !py-2 text-[13px]" /></div>
          <div className="flex items-end"><button disabled={busy} className="rounded-xl bg-[#2bb6a3] px-5 py-2.5 text-[13.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "…" : "Simpan"}</button></div>
        </form>
      )}

      <div className="card overflow-hidden p-0">
        <table className="w-full text-[13px]">
          <thead><tr className="bg-navy text-left text-[11px] uppercase text-white">
            <th className="px-[14px] py-3">Kode</th><th className="px-[14px] py-3">Potongan</th><th className="px-[14px] py-3">Pakai</th><th className="px-[14px] py-3">Kedaluwarsa</th><th className="px-[14px] py-3">Status</th><th className="px-[14px] py-3"></th>
          </tr></thead>
          <tbody>
            {vouchers.map((v) => (
              <tr key={v.id} className="border-t border-[var(--border)]">
                <td className="px-[14px] py-3 font-extrabold">{v.kode}</td>
                <td className="px-[14px] py-3">{v.tipe === "persen" ? `${v.nilai}%` : rp(v.nilai)}</td>
                <td className="px-[14px] py-3">{v.terpakai}{v.max_pakai ? ` / ${v.max_pakai}` : ""}</td>
                <td className="px-[14px] py-3 text-ink-3">{v.expired || "—"}</td>
                <td className="px-[14px] py-3">
                  <button onClick={async () => { await toggleVoucher(v.id, !v.aktif); router.refresh(); }} className={"rounded-md px-2 py-0.5 text-[11.5px] font-bold " + (v.aktif ? "bg-[#e5f5ec] text-[#167a42]" : "bg-[#eef1f6] text-ink-3")}>{v.aktif ? "Aktif" : "Nonaktif"}</button>
                </td>
                <td className="px-[14px] py-3 text-right"><button onClick={async () => { if (confirm("Hapus voucher?")) { await deleteVoucher(v.id); router.refresh(); } }} className="text-[12px] text-ink-3 hover:text-[#a5292f] hover:underline">Hapus</button></td>
              </tr>
            ))}
            {vouchers.length === 0 && <tr><td colSpan={6} className="px-[14px] py-10 text-center text-ink-3">Belum ada voucher.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
