import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddOrder } from "@/components/add-order";
import { OrdersTable, type OrderRow } from "@/components/orders-table";
import { ExportListButton } from "@/components/export-list-button";
import { getActiveProducts } from "@/lib/catalog";
import { type Order } from "@/lib/types";
import { getCompany } from "@/lib/company";
import { normalizePhone } from "@/lib/phone";
import { buildAccMessage } from "@/lib/wa-messages";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [{ data: orders }, { data: customers }, products, { data: payments }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, work_order_no, status, order_date, deadline, total, notes, customers(instansi, nama_pic, whatsapp)")
      .order("order_date", { ascending: false }),
    supabase.from("customers").select("id, instansi, nama_pic").order("created_at", { ascending: false }),
    getActiveProducts(),
    supabase.from("payments").select("order_id, amount"),
  ]);

  const rows = (orders ?? []) as unknown as Order[];
  const paidByOrder = new Map<string, number>();
  for (const p of (payments ?? []) as any[]) paidByOrder.set(p.order_id, (paidByOrder.get(p.order_id) ?? 0) + Number(p.amount ?? 0));

  const company = await getCompany();
  const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://latitude-lbms.vercel.app";

  // resi/kurir per order (toleran bila kolom belum ada)
  const shipMap = new Map<string, { resi: string | null; kurir: string | null }>();
  {
    const { data: ships } = await supabase.from("orders").select("id, resi, kurir");
    for (const s of (ships ?? []) as any[]) shipMap.set(s.id, { resi: s.resi ?? null, kurir: s.kurir ?? null });
  }

  // admin/marketing per order (toleran bila kolom belum ada)
  const mktMap = new Map<string, string | null>();
  {
    const { data: mkts } = await supabase.from("orders").select("id, admin_marketing");
    for (const m of (mkts ?? []) as any[]) mktMap.set(m.id, m.admin_marketing ?? null);
  }

  const orderRows: OrderRow[] = rows.map((o) => {
    const phone = normalizePhone((o.customers as any)?.whatsapp);
    const ship = shipMap.get(o.id);
    const msg = buildAccMessage({
      namaPic: o.customers?.nama_pic,
      company: company.nama,
      woNo: o.work_order_no,
      site: SITE,
      id: o.id,
      resi: ship?.resi ?? null,
      kurir: ship?.kurir ?? null,
    });
    return {
      id: o.id,
      work_order_no: o.work_order_no,
      status: o.status,
      total: Number(o.total ?? 0),
      paid: paidByOrder.get(o.id) ?? 0,
      deadline: o.deadline ?? null,
      nama: (o.customers?.nama_pic ?? "") as string,
      instansi: (o.customers?.instansi ?? "") as string,
      catatan: (o.notes ?? "") as string,
      marketing: mktMap.get(o.id) ?? null,
      waLink: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : null,
    };
  });
  const custOpts = (customers ?? []).map((c: any) => ({
    id: c.id as string,
    label: (c.instansi || c.nama_pic) as string,
  }));
  const prodOpts = (products ?? []).map((p: any) => ({
    id: p.id as string,
    nama: p.nama as string,
    base_price: Number(p.base_price ?? 0),
  }));

  return (
    <>
      <Topbar title="Sales & Order" subtitle="Pesanan & work order" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Sales & Order Management</h2>
            <p className="text-[13px] text-ink-2">Nomor WO, invoice &amp; piutang dibuat otomatis saat order dibuat</p>
          </div>
          <div className="flex items-center gap-2">
            <ExportListButton
              rows={orderRows.map((o) => ({
                wo: o.work_order_no,
                pelanggan: o.nama,
                instansi: o.instansi,
                marketing: o.marketing ?? "",
                catatan: o.catatan,
                status: o.status,
                bayar: o.paid >= o.total && o.total > 0 ? "Lunas" : o.paid > 0 ? "DP" : "Belum Bayar",
                total: o.total,
                dibayar: o.paid,
                deadline: o.deadline ?? "",
              }))}
              columns={[
                { key: "wo", label: "Work Order" },
                { key: "pelanggan", label: "Pelanggan" },
                { key: "instansi", label: "Instansi" },
                { key: "marketing", label: "Marketing" },
                { key: "catatan", label: "Catatan" },
                { key: "status", label: "Status" },
                { key: "bayar", label: "Status Bayar" },
                { key: "total", label: "Total" },
                { key: "dibayar", label: "Dibayar" },
                { key: "deadline", label: "Deadline" },
              ]}
              filename="daftar-order-{date}.xlsx"
              title="Daftar Order — Latitude Project"
            />
            <AddOrder customers={custOpts} products={prodOpts} />
          </div>
        </div>

        <OrdersTable rows={orderRows} showWa canEditStatus={["owner", "sales", "produksi"].includes(profile.role)} />
      </div>
    </>
  );
}
