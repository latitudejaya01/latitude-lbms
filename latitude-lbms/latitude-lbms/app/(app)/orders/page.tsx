import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddOrder } from "@/components/add-order";
import { rp, tgl } from "@/lib/format";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [{ data: orders }, { data: customers }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, work_order_no, status, order_date, deadline, total, customers(instansi, nama_pic)")
      .order("order_date", { ascending: false }),
    supabase.from("customers").select("id, instansi, nama_pic").order("created_at", { ascending: false }),
  ]);

  const rows = (orders ?? []) as unknown as Order[];
  const custOpts = (customers ?? []).map((c: any) => ({
    id: c.id as string,
    label: (c.instansi || c.nama_pic) as string,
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
          <div className="flex flex-col items-end">
            <AddOrder customers={custOpts} />
          </div>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Work Order</th>
                <th className="px-[14px] py-3">Pelanggan</th>
                <th className="px-[14px] py-3">Status</th>
                <th className="px-[14px] py-3 text-right">Total</th>
                <th className="px-[14px] py-3">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-t border-[#eef1f6] hover:bg-teal/5">
                  <td className="px-[14px] py-3 font-bold">
                    <Link href={`/orders/${o.id}`} className="text-teal-2 hover:underline">
                      {o.work_order_no}
                    </Link>
                  </td>
                  <td className="px-[14px] py-3">{o.customers?.instansi ?? o.customers?.nama_pic ?? "-"}</td>
                  <td className="px-[14px] py-3">{o.status}</td>
                  <td className="px-[14px] py-3 text-right font-bold">{rp(o.total)}</td>
                  <td className="px-[14px] py-3">{tgl(o.deadline)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-[14px] py-10 text-center text-ink-3">
                    Belum ada order. Klik “Order Baru”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
