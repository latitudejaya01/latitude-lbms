"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { assignOrderVendor } from "@/app/(app)/vendors/actions";

export function OrderVendor({
  orderId, vendorId, vendors, canManage,
}: {
  orderId: string;
  vendorId: string | null;
  vendors: { id: string; nama: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [val, setVal] = useState(vendorId ?? "");
  const [busy, setBusy] = useState(false);
  const cur = vendors.find((v) => v.id === (vendorId ?? ""));

  async function save(v: string) {
    setVal(v); setBusy(true);
    await assignOrderVendor(orderId, v || null);
    setBusy(false); router.refresh();
  }

  return (
    <div className="card p-5">
      <h3 className="mb-1 text-[14px] font-extrabold">Vendor / Penjahit</h3>
      {!canManage ? (
        <p className="text-[13px] text-ink-2">{cur ? cur.nama : "Belum ditetapkan"}</p>
      ) : (
        <>
          <p className="mb-2 text-[12px] text-ink-3">Pilih penjahit/vendor yang mengerjakan order ini.</p>
          <select value={val} onChange={(e) => save(e.target.value)} disabled={busy} className="input w-full !py-2 text-[13px]">
            <option value="">— belum ditetapkan —</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.nama}</option>)}
          </select>
          {vendors.length === 0 && <p className="mt-2 text-[11.5px] text-ink-3">Belum ada vendor. Tambahkan dulu di menu Vendor / Penjahit.</p>}
        </>
      )}
    </div>
  );
}
