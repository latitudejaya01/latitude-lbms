"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PIPELINE } from "@/lib/types";
import { setOrderStatus } from "@/app/(app)/orders/actions";

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [val, setVal] = useState(status);
  const [pending, start] = useTransition();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value;
    setVal(next);
    start(async () => {
      const res = await setOrderStatus(orderId, next);
      if ((res as any)?.error) { setVal(status); alert((res as any).error); }
      else router.refresh();
    });
  }

  return (
    <select
      value={val}
      onChange={onChange}
      disabled={pending}
      onClick={(e) => e.stopPropagation()}
      className="input !w-auto !py-1 !text-[12px] disabled:opacity-60"
      title="Ubah status order"
    >
      {PIPELINE.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
    </select>
  );
}
