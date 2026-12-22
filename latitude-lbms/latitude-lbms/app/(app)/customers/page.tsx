import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddCustomer } from "@/components/add-customer";
import { CustomersTable, type CustomerRow } from "@/components/customers-table";
import type { Customer } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from("customers")
    .select("id, customer_code, nama_pic, instansi, whatsapp, instagram, lokasi, source, produk_minat, potensi_value, status, created_at")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as Customer[];
  const custRows: CustomerRow[] = rows.map((c) => ({
    id: c.id,
    customer_code: c.customer_code,
    nama_pic: c.nama_pic,
    instansi: c.instansi ?? null,
    whatsapp: c.whatsapp ?? null,
    instagram: c.instagram ?? null,
    produk_minat: c.produk_minat ?? null,
    potensi_value: Number(c.potensi_value ?? 0),
    status: c.status,
  }));

  return (
    <>
      <Topbar title="Customer & CRM" subtitle="Pelanggan & calon pelanggan" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Customer & CRM</h2>
            <p className="text-[13px] text-ink-2">Database pelanggan Latitude Project</p>
          </div>
          <AddCustomer />
        </div>

        <CustomersTable rows={custRows} />
      </div>
    </>
  );
}
