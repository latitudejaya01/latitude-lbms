import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { ProfileForm } from "@/components/profile-form";
import { ROLE_LABEL } from "@/lib/nav";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <>
      <Topbar title="Profil Saya" subtitle="Kelola nama & password akun" profile={profile} />
      <div className="w-full max-w-[560px] p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal text-[18px] font-extrabold text-[#06201c]">
            {(profile.full_name || "U").slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="text-[17px] font-extrabold">{profile.full_name}</div>
            <div className="text-[12.5px] text-ink-3">{ROLE_LABEL[profile.role]}</div>
          </div>
        </div>
        <ProfileForm fullName={profile.full_name ?? ""} email={user?.email ?? ""} />
      </div>
    </>
  );
}
