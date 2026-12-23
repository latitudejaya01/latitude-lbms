"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setTestimonialApproved, deleteTestimonial } from "@/app/(app)/testimonials/actions";

export function TestimonialActions({ id, approved }: { id: string; approved: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center justify-end gap-2">
      <button
        onClick={() => start(async () => { await setTestimonialApproved(id, !approved); router.refresh(); })}
        disabled={pending}
        className={"rounded-lg px-3 py-1.5 text-[12px] font-extrabold " + (approved ? "bg-[#e5f5ec] text-[#167a42]" : "bg-[#2bb6a3] text-[#06201c]")}
      >
        {approved ? "✓ Tampil" : "Setujui & Tampilkan"}
      </button>
      <button
        onClick={() => { if (confirm("Hapus testimoni ini?")) start(async () => { await deleteTestimonial(id); router.refresh(); }); }}
        disabled={pending}
        className="text-[12px] text-ink-3 hover:text-[#a5292f] hover:underline"
      >
        Hapus
      </button>
    </div>
  );
}
