"use client";

import { useState } from "react";
import Link from "next/link";

type Item = { icon: string; tone: "r" | "y" | "g"; title: string; sub: string; href: string };

export function NotifBell({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && items === null) {
      setLoading(true);
      try { const r = await fetch("/api/notifications"); const j = await r.json(); setItems(Array.isArray(j.items) ? j.items : []); }
      catch { setItems([]); }
      setLoading(false);
    }
  }

  const dot = (t: string) => (t === "r" ? "bg-[#cf3b43]" : t === "y" ? "bg-[#c7891a]" : "bg-[#167a42]");

  return (
    <div className="relative">
      <button
        onClick={toggle}
        aria-label="Notifikasi"
        className="relative flex h-9 w-9 flex-none items-center justify-center rounded-lg text-ink hover:bg-[var(--elev)]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {count > 0 && (
          <span className="notif-badge absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#cf3b43] px-1 text-[10px] font-bold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-[46px] z-50 w-[310px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <span className="text-[13.5px] font-extrabold">Notifikasi</span>
              {items && items.length > 0 && <span className="rounded-full bg-[#cf3b43] px-2 py-0.5 text-[10.5px] font-bold text-white">{items.length}</span>}
            </div>
            <div className="max-h-[360px] overflow-y-auto">
              {loading && <div className="px-4 py-6 text-center text-[12.5px] text-ink-3">Memuat…</div>}
              {!loading && items && items.length === 0 && (
                <div className="px-4 py-8 text-center text-[12.5px] text-ink-3">✅ Semua aman — tidak ada yang perlu perhatian.</div>
              )}
              {!loading && items && items.map((it, i) => (
                <Link key={i} href={it.href} onClick={() => setOpen(false)} className="flex items-start gap-3 border-b border-[var(--border)] px-4 py-2.5 last:border-0 hover:bg-[var(--subtle)]">
                  <span className="mt-0.5 text-[15px]">{it.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className={"h-1.5 w-1.5 rounded-full " + dot(it.tone)} />
                      <span className="truncate text-[12.5px] font-bold">{it.title}</span>
                    </span>
                    <span className="block truncate text-[11.5px] text-ink-3">{it.sub}</span>
                  </span>
                </Link>
              ))}
            </div>
            <Link href="/digest" onClick={() => setOpen(false)} className="block border-t border-[var(--border)] px-4 py-2.5 text-center text-[12px] font-bold text-teal-2 hover:bg-[var(--subtle)]">
              Lihat Ringkasan Harian lengkap →
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
