import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { QuotationsManager, type QuotationRow } from "@/components/quotations-manager";

export const dynamic = "force-dynamic";

export default async function QuotationsPage() {
  const profile = await requireProfile();
  if (!["owner", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();
  const { data } = await supabase.from("quotations").select("id, no, nama, instansi, total, status, valid_until, order_id").order("created_at", { ascending: false });
  const rows = (data ?? []) as QuotationRow[];

  return (
    <>
      <Topbar title="Penawaran" subtitle="Quotation / penawaran harga" profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Penawaran / Quotation</h2>
          <p className="text-[13px] text-ink-2">Buat penawaran harga profesional untuk dikirim ke customer. Kalau disetujui, 1 klik jadikan order.</p>
        </div>
        <QuotationsManager rows={rows} />
      </div>
    </>
  );
}
