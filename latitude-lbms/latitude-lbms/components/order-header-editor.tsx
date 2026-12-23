"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderHeader } from "@/app/(app)/orders/actions";

const KIRIM = ["Ambil di tempat (Depok)", "Kirim via ekspedisi (JNE/J&T/dll)", "COD / antar (area tertentu)"];

export function OrderHeaderEditor({
  orderId,
  deadline,
  metodeKirim,
  alamatKirim,
  adminMarketing,
  notes,
  resi,
  kurir,
  canManage,
}: {
  orderId: string;
  deadline: string | null;
  metodeKirim: string | null;
  alamatKirim: string | null;
  adminMarketing: string | null;
  notes: string | null;
  resi: string | null;
  kurir: string | null;
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dl, setDl] = useState(deadline ?? "");
  const [metode, setMetode] = useState(metodeKirim ?? "");
  const [alamat, setAlamat] = useState(alamatKirim ?? "");
  const [admin, setAdmin] = useState(adminMarketing ?? "");
  const [catatan, setCatatan] = useState(notes ?? "");
  const [noResi, setNoResi] = useState(resi ?? "");
  const [kurirV, setKurirV] = useState(kurir ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const metodeInList = !metode || KIRIM.includes(metode);

  if (!canManage) return null;

  async function save() {
    setErr(null); setOkMsg(null); setBusy(true);
    const fd = new FormData();
    fd.set("deadline", dl);
    fd.set("metode_kirim", metode);
    fd.set("alamat_kirim", alamat);
    fd.set("admin_marketing", admin);
    fd.set("notes", catatan);
    fd.set("resi", noResi);
    fd.set("kurir", kurirV);
    const res = await updateOrderHeader(orderId, fd);
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setOkMsg("Tersimpan.");
    router.refresh();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[14px] font-extrabold">Data Pengiriman &amp; Deadline</h3>
          <p className="text-[12px] text-ink-3">Lengkapi deadline, alamat &amp; metode kirim, dan admin/marketing — tampil di cetakan Work Order.</p>
        </div>
        <button onClick={() => { setOpen((o) => !o); setErr(null); setOkMsg(null); }} className="shrink-0 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-[12px] font-bold text-ink-2 hover:bg-[var(--subtle)]">
          {open ? "Tutup" : "✏️ Edit"}
        </button>
      </div>

      {!open ? (
        <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
          <div className="flex justify-between gap-3"><dt className="text-ink-3">Deadline</dt><dd className="text-right font-semibold">{deadline || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-3">Metode Kirim</dt><dd className="text-right font-semibold">{metodeKirim || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-3">Admin / Marketing</dt><dd className="text-right font-semibold">{adminMarketing || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-3">Alamat Kirim</dt><dd className="text-right font-semibold">{alamatKirim || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-3">Kurir</dt><dd className="text-right font-semibold">{kurir || "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink-3">No. Resi</dt><dd className="text-right font-semibold">{resi || "—"}</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-ink-3">Catatan Pesanan (dari link)</dt>
            <dd className="mt-0.5 whitespace-pre-line rounded-lg bg-[var(--subtle)] px-3 py-2 text-[12.5px]">{notes || "—"}</dd>
          </div>
        </dl>
      ) : (
        <div className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12.5px] font-bold text-ink-2">Deadline Selesai</label>
              <input type="date" value={dl} onChange={(e) => setDl(e.target.value)} className="input w-full !py-2 text-[13px]" />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-bold text-ink-2">Admin / Marketing</label>
              <input value={admin} onChange={(e) => setAdmin(e.target.value)} placeholder="Nama admin yang menangani" className="input w-full !py-2 text-[13px]" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-bold text-ink-2">Metode Kirim</label>
            <select value={metodeInList ? metode : "__custom"} onChange={(e) => setMetode(e.target.value === "__custom" ? "" : e.target.value)} className="input w-full !py-2 text-[13px]">
              <option value="">— pilih —</option>
              {KIRIM.map((k) => <option key={k} value={k}>{k}</option>)}
              <option value="__custom">Lainnya (ketik manual)…</option>
            </select>
            {!metodeInList && (
              <input value={metode} onChange={(e) => setMetode(e.target.value)} placeholder="Tulis metode kirim" className="input mt-2 w-full !py-2 text-[13px]" />
            )}
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-bold text-ink-2">Alamat Pengiriman</label>
            <textarea value={alamat} onChange={(e) => setAlamat(e.target.value)} rows={2} placeholder="Alamat lengkap tujuan kirim (kosongkan kalau ambil di tempat)" className="input w-full !py-2 text-[13px]" />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12.5px] font-bold text-ink-2">Kurir / Ekspedisi</label>
              <input value={kurirV} onChange={(e) => setKurirV(e.target.value)} placeholder="JNE / J&T / SiCepat / COD…" className="input w-full !py-2 text-[13px]" />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-bold text-ink-2">No. Resi</label>
              <input value={noResi} onChange={(e) => setNoResi(e.target.value)} placeholder="Nomor resi pengiriman" className="input w-full !py-2 text-[13px]" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-bold text-ink-2">Catatan Pesanan (dari link)</label>
            <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={4} placeholder="Ringkasan pesanan yang diisi customer dari link — bisa kamu edit/lengkapi." className="input w-full !py-2 text-[13px]" />
          </div>

          {err && <div className="rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
          {okMsg && <div className="rounded-[10px] bg-[#e5f5ec] px-3 py-2 text-[12.5px] font-semibold text-[#167a42]">{okMsg}</div>}

          <div className="flex gap-2">
            <button onClick={save} disabled={busy} className="rounded-xl bg-[#2bb6a3] px-5 py-2.5 text-[13.5px] font-extrabold text-[#06201c] disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan"}</button>
            <button onClick={() => setOpen(false)} className="rounded-xl px-4 py-2.5 text-[13.5px] font-bold text-ink-2 hover:bg-[var(--subtle)]">Batal</button>
          </div>
        </div>
      )}
    </div>
  );
}
