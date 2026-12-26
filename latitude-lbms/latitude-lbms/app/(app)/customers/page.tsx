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
    .select("id, customer_code, nama_pic, instansi, whatsapp, instagram, lokasi, source, sumber_info, produk_minat, potensi_value, status, created_at")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as Customer[];

  // Kategori (toleran: kolom baru 0018) — diambil terpisah agar halaman tetap jalan
  const katMap = new Map<string, string | null>();
  { const { data: kd } = await supabase.from("customers").select("id, kategori"); for (const k of kd ?? []) katMap.set((k as any).id, (k as any).kategori ?? null); }

  // Marketing per customer: utamakan kolom customer (toleran), fallback order terbaru yang terisi
  const mktByCust = new Map<string, string>();
  {
    const { data: od } = await supabase.from("orders").select("customer_id, admin_marketing, order_date").order("order_date", { ascending: false });
    for (const o of (od ?? []) as any[]) {
      const v = String(o.admin_marketing ?? "").trim();
      if (v && o.customer_id && !mktByCust.has(o.customer_id)) mktByCust.set(o.customer_id, v);
    }
  }
  {
    const { data: cm } = await supabase.from("customers").select("id, marketing");
    for (const c of (cm ?? []) as any[]) { const v = String(c.marketing ?? "").trim(); if (v) mktByCust.set(c.id, v); }
  }

  const custRows: CustomerRow[] = rows.map((c) => ({
    id: c.id,
    customer_code: c.customer_code,
    nama_pic: c.nama_pic,
    instansi: c.instansi ?? null,
    kategori: katMap.get(c.id) ?? null,
    marketing: mktByCust.get(c.id) ?? null,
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
              rows={rows.map((c) => ({
                kode: c.customer_code,
                nama: c.nama_pic,
                instansi: c.instansi ?? "",
                kategori: katMap.get(c.id) ?? "",
                marketing: mktByCust.get(c.id) ?? "",
                whatsapp: c.whatsapp ?? "",
                instagram: c.instagram ?? "",
                lokasi: c.lokasi ?? "",
                produk: c.produk_minat ?? "",
                sumber: c.source ?? "",
                info: (c as any).sumber_info ?? "",
                potensi: Number(c.potensi_value ?? 0),
                status: c.status,
                tanggal: c.created_at ? new Date(c.created_at).toLocaleDateString("id-ID") : "",
              }))}
              columns={[
                { key: "kode", label: "Kode" },
                { key: "nama", label: "Nama PIC" },
                { key: "instansi", label: "Instansi" },
                { key: "kategori", label: "Kategori" },
                { key: "marketing", label: "Marketing" },
                { key: "whatsapp", label: "WhatsApp" },
                { key: "instagram", label: "Instagram" },
                { key: "lokasi", label: "Lokasi" },
                { key: "produk", label: "Produk Minat" },
                { key: "sumber", label: "Sumber Lead" },
                { key: "info", label: "Tahu Latitude dari" },
                { key: "potensi", label: "Potensi (Rp)" },
                { key: "status", label: "Status" },
                { key: "tanggal", label: "Tgl Daftar" },
              ]}
              filename="database-customer-{date}.xlsx"
              title="Database Customer — Latitude Project"
            />
            <AddCustomer />
          </div>
        </div>

        <CustomersTable rows={custRows} />
      </div>
    </>
  );
}
