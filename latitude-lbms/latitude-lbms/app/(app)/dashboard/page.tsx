import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { rpc } from "@/lib/format";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

const DELIVERED = ["pelunasan_pengiriman", "aftersales"];

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = createClient();

  const [{ data: orders }, { count: custCount }, { count: leadCount }] = await Promise.all([
    supabase.from("orders").select("id, work_order_no, status, total, deadline, customers(instansi, nama_pic)").order("order_date", { ascending: false }),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("customers").select("id", { count: "exact", head: true }).in("status", ["lead", "follow_up"]),
  ]);

  const rows = (orders ?? []) as unknown as Order[];
  const omzet = rows.reduce((a, o) => a + Number(o.total ?? 0), 0);
  const pendapatanDiakui = rows.filter((o) => DELIVERED.includes(o.status)).reduce((a, o) => a + Number(o.total ?? 0), 0);
  const aktif = rows.filter((o) => !DELIVERED.includes(o.status) && o.status !== "inquiry" && o.status !== "konsultasi").length;
  const selesai = rows.filter((o) => DELIVERED.includes(o.status)).length;

  const kpis: { label: string; value: string; tone: string }[] = [
    { label: "Total Penjualan (Omzet)", value: rpc(omzet), tone: "text-teal-2" },
    { label: "Pendapatan Diakui", value: rpc(pendapatanDiakui), tone: "text-[#2f6fd0]" },
    { label: "Order Berjalan", value: String(aktif), tone: "text-ink" },
    { label: "Order Selesai", value: String(selesai), tone: "text-teal-2" },
    { label: "Total Customer", value: String(custCount ?? 0), tone: "text-ink" },
    { label: "Calon Customer (lead)", value: String(leadCount ?? 0), tone: "text-[#c7891a]" },
  ];

  return (
    <>
      <Topbar title="Dashboard" subtitle="Ringkasan perusahaan" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-5">
          <h2 className="text-[20px] font-extrabold">Dashboard Owner</h2>
          <p className="text-[13px] text-ink-2">Kondisi Latitude Project — data real-time dari database</p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {kpis.map((k) => (
            <div key={k.label} className="card p-[18px]">
              <div className="text-[12.5px] font-bold text-ink-2">{k.label}</div>
              <div className={"mt-2.5 text-[23px] font-extrabold " + k.tone}>{k.value}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center justify-between border-b border-[#eef1f6] px-[18px] py-[15px]">
            <h3 className="text-[14.5px] font-extrabold">Order Terbaru</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                  <th className="px-[14px] py-3">Work Order</th>
                  <th className="px-[14px] py-3">Pelanggan</th>
                  <th className="px-[14px] py-3">Status</th>
                  <th className="px-[14px] py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((o) => (
                  <tr key={o.id} className="border-t border-[#eef1f6]">
                    <td className="px-[14px] py-3 font-bold">{o.work_order_no}</td>
                    <td className="px-[14px] py-3">{o.customers?.instansi ?? o.customers?.nama_pic ?? "-"}</td>
                    <td className="px-[14px] py-3">{o.status}</td>
                    <td className="px-[14px] py-3 text-right font-bold">{rpc(o.total)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-[14px] py-10 text-center text-ink-3">
                      Belum ada order. Tambahkan di menu Sales &amp; Order.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
