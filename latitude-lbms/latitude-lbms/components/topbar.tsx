import { initials } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/nav";
import type { Profile } from "@/lib/types";
import { SignOutButton } from "./signout-button";
import { ThemeToggle } from "./theme-toggle";
import { GlobalSearch } from "./global-search";

export function Topbar({ title, subtitle, profile }: { title: string; subtitle?: string; profile: Profile }) {
  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center gap-4 border-b border-[var(--border)] bg-[var(--topbar-bg)] px-6 backdrop-blur">
      <div className="font-extrabold">
        <div className="text-[17px] leading-tight">{title}</div>
        {subtitle && <div className="text-[11.5px] font-semibold text-ink-3">{subtitle}</div>}
      </div>
      <div className="ml-auto flex items-center gap-3">
        <GlobalSearch />
        <ThemeToggle />
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--elev)] px-2.5 py-1.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal text-[12px] font-extrabold text-[#06201c]">
            {initials(profile.full_name)}
          </span>
          <div className="leading-tight">
            <div className="text-[12.5px] font-bold">{profile.full_name}</div>
            <div className="text-[11px] text-ink-3">{ROLE_LABEL[profile.role]}</div>
          </div>
        </div>
        <SignOutButton />
      </div>
    </header>
  );
}
