import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddCustomer } from "@/components/add-customer";
import { CustomersTable, type CustomerRow } from "@/components/customers-table";
import { ExportListButton } from "@/components/export-list-button";
import { CopyLinkButton } from "@/components/copy-link-button";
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
          <div className="flex items-center gap-2">
            <CopyLinkButton path="/daftar" label="🔗 Link Form Customer" />
            <ExportListButton
              rows={custRows.map((c) => ({
                kode: c.customer_code,
                nama: c.nama_pic,
                instansi: c.instansi ?? "",
                whatsapp: c.whatsapp ?? "",
                instagram: c.instagram ?? "",
                produk: c.produk_minat ?? "",
                potensi: c.potensi_value,
                status: c.status,
              }))}
              columns={[
                { key: "kode", label: "Kode" },
                { key: "nama", label: "Nama PIC" },
                { key: "instansi", label: "Instansi" },
                { key: "whatsapp", label: "WhatsApp" },
                { key: "instagram", label: "Instagram" },
                { key: "produk", label: "Produk Minat" },
                { key: "potensi", label: "Potensi (Rp)" },
                { key: "status", label: "Status" },
              ]}
              filename="daftar-customer-{date}.xlsx"
              title="Daftar Customer — Latitude Project"
            />
            <AddCustomer />
          </div>
        </div>

        <CustomersTable rows={custRows} />
      </div>
    </>
  );
}
