"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearSizeRecap } from "@/app/(app)/orders/namelist-actions";
import { sortSizes, totalQty, type SizeRow } from "@/lib/sizes";

export function SizeRecapCard({ orderId, recap, canManage }: { orderId: string; recap: SizeRow[]; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (!recap.length) return null;

  function clear() {
    if (!confirm("Hapus rekap ukuran ini?")) return;
    start(async () => { await clearSizeRecap(orderId); router.refresh(); });
  }

  return (
    <div className="card p-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Rekap Jumlah per Ukuran</h3>
        {canManage && <button onClick={clear} disabled={pending} className="text-[12px] font-semibold text-[#c0392b] hover:underline disabled:opacity-50">Hapus rekap</button>}
      </div>
      <div className="flex flex-wrap gap-2">
        {sortSizes(recap).map((r) => (
          <span key={r.size_label} className="rounded-lg bg-[var(--field)] px-3 py-1.5 text-[13px] font-bold">{r.size_label}: {r.qty}</span>
        ))}
        <span className="rounded-lg bg-teal/15 px-3 py-1.5 text-[13px] font-extrabold text-teal-2">Total: {totalQty(recap)} pcs</span>
      </div>
      <p className="mt-2 text-[11.5px] text-ink-3">Diimpor dari Excel, terpisah dari daftar nama.</p>
    </div>
  );
}
