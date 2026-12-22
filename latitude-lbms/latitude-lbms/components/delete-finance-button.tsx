"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deletePayment, deleteExpense } from "@/app/(app)/finance/actions";

export function DeleteFinanceButton({ id, kind }: { id: string; kind: "payment" | "expense" }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function onClick() {
    const label = kind === "payment" ? "pembayaran" : "pengeluaran";
    if (!confirm(`Hapus ${label} ini? Tindakan tidak bisa dibatalkan.`)) return;
    start(async () => {
      const res = kind === "payment" ? await deletePayment(id) : await deleteExpense(id);
      if (res?.error) alert(res.error);
      else router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      title="Hapus"
      className="text-[12px] font-semibold text-ink-3 hover:text-[#a5292f] hover:underline disabled:opacity-50"
    >
      {pending ? "…" : "Hapus"}
    </button>
  );
}
