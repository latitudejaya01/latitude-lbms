"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceOrder, deleteOrder } from "@/app/(app)/orders/actions";

export function OrderActions({
  orderId,
  status,
  nextLabel,
  canManage,
}: {
  orderId: string;
  status: string;
  nextLabel: string | null;
  canManage: boolean;
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div className="flex flex-wrap items-center gap-2">
      {err && <span className="w-full rounded-[8px] bg-[#fbe7e8] px-2.5 py-1.5 text-[12px] font-semibold text-[#a5292f]">{err}</span>}
      <Link href={`/print/invoice/${orderId}`} target="_blank" className="btn">
        ⎙ Invoice
      </Link>
      <Link href={`/print/wo/${orderId}`} target="_blank" className="btn">
        ⎙ Work Order
      </Link>
      <Link href={`/print/wo-produksi/${orderId}`} target="_blank" className="btn">
        🏭 SPK Produksi
      </Link>
      <Link href={`/print/struk/${orderId}`} target="_blank" className="btn">
        🧾 Struk
      </Link>
      {canManage && nextLabel && (
        <button
          className="btn btn-teal disabled:opacity-60"
          disabled={pending}
          onClick={() => start(() => advanceOrder(orderId, status).then(() => {}))}
        >
          Lanjut ke &quot;{nextLabel}&quot; →
        </button>
      )}
      {canManage && (
        <button
          className="btn !border-[#f0c4c6] !text-[#a5292f] disabled:opacity-60"
          disabled={pending}
          onClick={() => {
            if (!confirm("Hapus order ini beserta pembayaran & invoice-nya? Tindakan tidak bisa dibatalkan.")) return;
            setErr(null);
            start(async () => {
              const res = await deleteOrder(orderId);
              if (res?.error) setErr(res.error);
              else router.push("/orders");
            });
          }}
        >
          Hapus
        </button>
      )}
    </div>
  );
}
