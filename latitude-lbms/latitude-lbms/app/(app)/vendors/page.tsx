import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { VendorsManager, type VendorRow } from "@/components/vendors-manager";

export const dynamic = "force-dynamic";

export default async function VendorsPage() {
  const profile = await requireProfile();
  if (!["owner", "produksi", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const [{ data: vendors }, { data: pays }, { data: orders }] = await Promise.all([
    supabase.from("vendors").select("id, nama, whatsapp, spesialisasi, kota").order("nama"),
    supabase.from("vendor_payments").select("vendor_id, amount"),
    supabase.from("orders").select("vendor_id").not("vendor_id", "is", null),
  ]);
  const paidBy = new Map<string, number>();
  for (const p of pays ?? []) paidBy.set((p as any).vendor_id, (paidBy.get((p as any).vendor_id) ?? 0) + Number((p as any).amount ?? 0));
  const jobsBy = new Map<string, number>();
  for (const o of orders ?? []) jobsBy.set((o as any).vendor_id, (jobsBy.get((o as any).vendor_id) ?? 0) + 1);

  const rows: VendorRow[] = (vendors ?? []).map((v: any) => ({
    id: v.id, nama: v.nama, whatsapp: v.whatsapp, spesialisasi: v.spesialisasi, kota: v.kota,
    totalPaid: paidBy.get(v.id) ?? 0, jobs: jobsBy.get(v.id) ?? 0,
  }));

  return (
    <>
      <Topbar title="Vendor / Penjahit" subtitle="Mitra produksi & pembayarannya" profile={profile} />
      <div className="w-full max-w-[1180px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Vendor / Penjahit</h2>
          <p className="text-[13px] text-ink-2">Kelola penjahit/vendor produksi, catat pembayaran ke mereka, dan lihat berapa order yang mereka kerjakan.</p>
        </div>
        <VendorsManager vendors={rows} />
      </div>
    </>
  );
}
