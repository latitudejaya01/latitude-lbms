import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { Topbar } from "@/components/topbar";
import { AsistenChat } from "@/components/asisten-chat";

export const dynamic = "force-dynamic";

export default async function AsistenPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");

  return (
    <>
      <Topbar title="Asisten AI" subtitle="Tanya-jawab bisnis dari data aplikasimu" profile={profile} />
      <div className="w-full max-w-[820px] p-6">
        <AsistenChat />
      </div>
    </>
  );
}
