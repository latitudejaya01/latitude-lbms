import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { VendorsManager, type VendorRow } from "@/components/vendors-manager";
import { ExportListButton } from "@/components/export-list-button";

export const dynamic = "force-dynamic";

export default async function VendorsPage() {
  const profile = await requireProfile();
  if (!["owner", "produksi", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const [{ data: vendors }, { data: pays }, { data: orders }] = await Promise.all([
    supabase.from("vendors").select("id, nama, whatsapp, spesialisasi, kota, catatan").order("nama"),
    supabase.from("vendor_payments").select("vendor_id, amount"),
    supabase.from("orders").select("vendor_id").not("vendor_id", "is", null),
  ]);
  const paidBy = new Map<string, number>();
  for (const p of pays ?? []) paidBy.set((p as any).vendor_id, (paidBy.get((p as any).vendor_id) ?? 0) + Number((p as any).amount ?? 0));
  const jobsBy = new Map<string, number>();
  for (const o of orders ?? []) jobsBy.set((o as any).vendor_id, (jobsBy.get((o as any).vendor_id) ?? 0) + 1);

  const rows: VendorRow[] = (vendors ?? []).map((v: any) => ({
    id: v.id, nama: v.nama, whatsapp: v.whatsapp, spesialisasi: v.spesialisasi, kota: v.kota, catatan: v.catatan ?? "",
    totalPaid: paidBy.get(v.id) ?? 0, jobs: jobsBy.get(v.id) ?? 0,
  }));

  return (
    <>
      <Topbar title="Vendor / Penjahit" subtitle="Mitra produksi & pembayarannya" profile={profile} />
      <div className="w-full max-w-[1180px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Vendor / Penjahit</h2>
            <p className="text-[13px] text-ink-2">Kelola penjahit/vendor produksi, catat pembayaran ke mereka, dan lihat berapa order yang mereka kerjakan.</p>
          </div>
          <ExportListButton
            rows={(vendors ?? []).map((v: any) => ({
              nama: v.nama,
              whatsapp: v.whatsapp ?? "",
              spesialisasi: v.spesialisasi ?? "",
              kota: v.kota ?? "",
              jobs: jobsBy.get(v.id) ?? 0,
              dibayar: paidBy.get(v.id) ?? 0,
              catatan: v.catatan ?? "",
            }))}
            columns={[
              { key: "nama", label: "Nama Vendor" },
              { key: "whatsapp", label: "WhatsApp" },
              { key: "spesialisasi", label: "Spesialisasi" },
              { key: "kota", label: "Kota" },
              { key: "jobs", label: "Jml Order" },
              { key: "dibayar", label: "Total Dibayar (Rp)" },
              { key: "catatan", label: "Catatan" },
            ]}
            filename="database-vendor-{date}.xlsx"
            title="Database Vendor / Penjahit — Latitude Project"
          />
        </div>
        <VendorsManager vendors={rows} />
      </div>
    </>
  );
}
