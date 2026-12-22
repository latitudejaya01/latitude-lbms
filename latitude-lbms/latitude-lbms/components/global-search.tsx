"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const v = q.trim(); if (v) router.push(`/search?q=${encodeURIComponent(v)}`); }}
      className="hidden sm:block"
    >
      <div className="relative">
        <i className="ti ti-search pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[14px] text-ink-3" aria-hidden="true" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari order / customer…"
          autoComplete="off"
          className="input !w-[200px] !py-1.5 !pl-8 text-[13px] lg:!w-[240px]"
        />
      </div>
    </form>
  );
}
