import { requireProfile } from "@/lib/auth";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { SettingsForm } from "@/components/settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const profile = await requireProfile();
  const company = await getCompany();

  return (
    <>
      <Topbar title="Pengaturan" subtitle="Identitas perusahaan & keamanan" profile={profile} />
      <div className="w-full max-w-[920px] p-6">
        {profile.role !== "owner" ? (
          <div className="card p-6 text-[13px] text-ink-2">Halaman ini hanya untuk Owner.</div>
        ) : (
          <>
            <div className="mb-4">
              <h2 className="text-[20px] font-extrabold">Pengaturan Perusahaan</h2>
              <p className="text-[13px] text-ink-2">Data ini dipakai di dokumen WO, Invoice, dan pendaftaran tim.</p>
            </div>
            <SettingsForm company={company} />
          </>
        )}
      </div>
    </>
  );
}
