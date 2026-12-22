import { requireProfile } from "@/lib/auth";
import { navForRole } from "@/lib/nav";
import { Sidebar } from "@/components/sidebar";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireProfile();
  const items = navForRole(profile.role);

  return (
    <div className="flex min-h-screen">
      <Sidebar items={items} />
      <div className="flex min-w-0 flex-1 flex-col md:ml-[252px]">{children}</div>
    </div>
  );
}
