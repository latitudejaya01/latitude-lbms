"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/nav";

export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const sections = Array.from(new Set(items.map((i) => i.section)));

  useEffect(() => setMounted(true), []);

  // Tutup menu & kunci scroll latar saat menu terbuka
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const drawer = (
    <div className="fixed inset-0 z-[9999] md:hidden">
      <div className="modal-overlay absolute inset-0 bg-black/55" onClick={() => setOpen(false)} />
      <aside className="drawer-pop absolute inset-y-0 left-0 flex w-[262px] max-w-[86vw] flex-col bg-navy text-[#cdd7e6] shadow-2xl">
        <div className="flex flex-none items-center justify-between border-b border-white/10 px-[18px] py-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/latitude-logo-white.png" alt="Latitude" className="h-8 w-auto" />
            <div className="text-[13.5px] font-extrabold tracking-wide text-white">LATITUDE</div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup"
            style={{ touchAction: "manipulation" }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[20px] text-[#9fb0c9] active:bg-white/10"
          >
            ✕
          </button>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto p-2.5">
          {sections.map((sec) => (
            <div key={sec}>
              <div className="px-3 pb-1.5 pt-3 text-[10.5px] font-bold uppercase tracking-wider text-[#5f6f88]">{sec}</div>
              {items.filter((i) => i.section === sec).map((i) => {
                const active = pathname === i.href || pathname.startsWith(i.href + "/");
                return (
                  <Link
                    key={i.key}
                    href={i.href}
                    onClick={() => setOpen(false)}
                    className={
                      "flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-semibold transition " +
                      (active ? "bg-teal/15 text-white" : "text-[#b4c1d4] hover:bg-white/5 hover:text-white")
                    }
                  >
                    <i className={"ti " + i.icon + " text-[17px] opacity-90"} aria-hidden="true" />
                    {i.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buka menu"
        style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
        className="relative z-10 -ml-1 mr-1 flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-[var(--border)] text-ink active:bg-[var(--elev)] hover:bg-[var(--elev)] md:hidden"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
      </button>

      {open && mounted ? createPortal(drawer, document.body) : null}
    </>
  );
}
