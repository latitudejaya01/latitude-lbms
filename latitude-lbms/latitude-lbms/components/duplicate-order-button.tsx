"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { duplicateOrder } from "@/app/(app)/orders/actions";

export function DuplicateOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function dup() {
    if (!confirm("Buat order baru dengan customer & item yang sama? (status mulai dari awal)")) return;
    start(async () => {
      const res = await duplicateOrder(orderId);
      if ((res as any)?.error) { alert((res as any).error); return; }
      const id = (res as any)?.id;
      if (id) router.push(`/orders/${id}`);
      else router.refresh();
    });
  }

  return (
    <button onClick={dup} disabled={pending} className="btn disabled:opacity-60" title="Buat pesanan serupa">
      {pending ? "Menyalin…" : "⧉ Duplikat"}
    </button>
  );
}
