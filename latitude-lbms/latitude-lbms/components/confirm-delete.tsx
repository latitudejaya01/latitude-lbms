"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export function ConfirmDelete({
  action,
  confirmText = "Hapus item ini?",
  label = "Hapus",
  className = "text-[11.5px] font-semibold text-[#c0392b] hover:underline disabled:opacity-50",
}: {
  action: () => Promise<{ ok?: boolean; error?: string } | void>;
  confirmText?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(confirmText)) return;
        start(async () => {
          const res = await action();
          if ((res as any)?.error) alert((res as any).error);
          else router.refresh();
        });
      }}
      className={className}
    >
      {pending ? "…" : label}
    </button>
  );
}
