import { requireProfile } from "@/lib/auth";
import { getCompany } from "@/lib/company";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { UsersManager } from "@/components/users-manager";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const profile = await requireProfile();

  if (profile.role !== "owner") {
    return (
      <>
        <Topbar title="Kelola Pengguna" profile={profile} />
        <div className="w-full max-w-[900px] p-6">
          <div className="card p-6 text-[13px] text-ink-2">Halaman ini hanya untuk Owner.</div>
        </div>
      </>
    );
  }

  const supabase = createClient();
  const company = await getCompany();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .order("role", { ascending: true });
  const rows = (data ?? []) as { id: string; full_name: string; role: UserRole; is_active: boolean }[];

  return (
    <>
      <Topbar title="Kelola Pengguna" subtitle="Tim & peran akses" profile={profile} />
      <div className="w-full max-w-[920px] p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Kelola Pengguna</h2>
            <p className="text-[13px] text-ink-2">Atur peran tim & aktif/nonaktif akun.</p>
          </div>
        </div>

        <div className="mb-4 rounded-[12px] border border-[#e7f0fc] bg-[#f3f8ff] p-4 text-[12.5px] text-[#235aa8]">
          <b>Cara menambah anggota tim:</b> minta mereka buka aplikasi → <b>Daftar</b> → masukkan{" "}
          <b>Kode Undangan</b> (saat ini: <b>{company.signup_code || "— belum diatur —"}</b>). Akun baru otomatis jadi{" "}
          <b>Sales</b>. Ganti kodenya di menu <b>Pengaturan</b> bila perlu. Setelah mereka terdaftar, kamu bisa ubah
          perannya di tabel bawah ini.
        </div>

        <UsersManager rows={rows} meId={profile.id} />
      </div>
    </>
  );
}
