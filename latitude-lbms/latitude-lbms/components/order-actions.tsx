"use client";

import Link from "next/link";
import { useTransition } from "react";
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

  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/print/invoice/${orderId}`} target="_blank" className="btn">
        ⎙ Invoice
      </Link>
      <Link href={`/print/wo/${orderId}`} target="_blank" className="btn">
        ⎙ Work Order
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
            if (confirm("Hapus order ini? Tindakan tidak bisa dibatalkan.")) {
              start(() => deleteOrder(orderId).then(() => {}));
            }
          }}
        >
          Hapus
        </button>
      )}
    </div>
  );
}
