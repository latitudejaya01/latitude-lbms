import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { VouchersManager, type VoucherRow } from "@/components/vouchers-manager";

export const dynamic = "force-dynamic";

export default async function VouchersPage() {
  const profile = await requireProfile();
  if (!["owner", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();
  const { data } = await supabase.from("vouchers").select("id, kode, tipe, nilai, aktif, max_pakai, terpakai, expired").order("created_at", { ascending: false });
  const rows = (data ?? []) as VoucherRow[];

  return (
    <>
      <Topbar title="Voucher / Promo" subtitle="Kode diskon untuk kampanye" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Voucher / Promo</h2>
          <p className="text-[13px] text-ink-2">Buat kode diskon (mis. ANGKATAN2026). Terapkan di detail order lewat kolom "Terapkan voucher" — otomatis jadi diskon di invoice.</p>
        </div>
        <VouchersManager vouchers={rows} />
      </div>
    </>
  );
}
