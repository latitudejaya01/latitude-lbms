"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/nav";

export function Sidebar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const sections = Array.from(new Set(items.map((i) => i.section)));

  return (
    <aside className="sidebar-glass fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col text-[#cdd7e6] md:flex">
      <div className="flex items-center gap-3 border-b border-white/10 px-[18px] py-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/latitude-logo-white.png" alt="Latitude" className="h-9 w-auto" />
        <div className="text-[14.5px] font-extrabold tracking-wide text-white">
          LATITUDE
          <span className="block text-[10.5px] font-semibold tracking-wider text-[#7f8ea6]">
            BUSINESS SYSTEM
          </span>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-2.5">
        {sections.map((sec) => (
          <div key={sec}>
            <div className="px-3 pb-1.5 pt-3 text-[10.5px] font-bold uppercase tracking-wider text-[#5f6f88]">
              {sec}
            </div>
            {items
              .filter((i) => i.section === sec)
              .map((i) => {
                const active = pathname === i.href || pathname.startsWith(i.href + "/");
                return (
                  <Link
                    key={i.key}
                    href={i.href}
                    className={
                      "relative flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-semibold transition " +
                      (active
                        ? "bg-teal/10 text-white before:absolute before:left-0 before:top-[7px] before:bottom-[7px] before:w-[3px] before:rounded before:bg-teal before:content-['']"
                        : "text-[#b4c1d4] hover:bg-[var(--elev)]/5 hover:text-white")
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
  );
}
