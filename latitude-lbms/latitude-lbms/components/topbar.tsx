import { initials } from "@/lib/format";
import { ROLE_LABEL, navForRole } from "@/lib/nav";
import type { Profile } from "@/lib/types";
import { SignOutButton } from "./signout-button";
import { ThemeToggle } from "./theme-toggle";
import { GlobalSearch } from "./global-search";
import { MobileNav } from "./mobile-nav";

export function Topbar({ title, subtitle, profile }: { title: string; subtitle?: string; profile: Profile }) {
  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center gap-3 border-b border-[var(--border)] bg-[var(--topbar-bg)] px-4 backdrop-blur md:gap-4 md:px-6">
      <MobileNav items={navForRole(profile.role)} />
      <div className="min-w-0 font-extrabold">
        <div className="truncate text-[15px] leading-tight md:text-[17px]">{title}</div>
        {subtitle && <div className="truncate text-[11.5px] font-semibold text-ink-3">{subtitle}</div>}
      </div>
      <div className="ml-auto flex items-center gap-3">
        <GlobalSearch />
        <ThemeToggle />
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--elev)] px-2.5 py-1.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal text-[12px] font-extrabold text-[#06201c]">
            {initials(profile.full_name)}
          </span>
          <div className="hidden leading-tight sm:block">
            <div className="max-w-[140px] truncate text-[12.5px] font-bold">{profile.full_name}</div>
            <div className="text-[11px] text-ink-3">{ROLE_LABEL[profile.role]}</div>
          </div>
        </div>
        <SignOutButton />
      </div>
    </header>
  );
}
