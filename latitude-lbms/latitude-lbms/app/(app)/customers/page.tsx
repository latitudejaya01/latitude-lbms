import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddCustomer } from "@/components/add-customer";
import { WaButton } from "@/components/wa-button";
import { rpc } from "@/lib/format";
import type { Customer } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, { t: string; c: string }> = {
  deal: { t: "Deal", c: "bg-[#e5f5ec] text-[#167a42]" },
  follow_up: { t: "Follow-up", c: "bg-[#fbf1dc] text-[#8a5e13]" },
  lead: { t: "Lead", c: "bg-[#e7f0fc] text-[#235aa8]" },
  lost: { t: "Lost", c: "bg-[#fbe7e8] text-[#a5292f]" },
};

export default async function CustomersPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from("customers")
    .select("id, customer_code, nama_pic, instansi, whatsapp, instagram, lokasi, source, produk_minat, potensi_value, status, created_at")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as Customer[];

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

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Kode</th>
                <th className="px-[14px] py-3">Customer</th>
                <th className="px-[14px] py-3">Kontak</th>
                <th className="px-[14px] py-3">Produk</th>
                <th className="px-[14px] py-3 text-right">Potensi</th>
                <th className="px-[14px] py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const s = STATUS_LABEL[c.status] ?? { t: c.status, c: "bg-[#eef1f6] text-ink-2" };
                return (
                  <tr key={c.id} className="border-t border-[var(--border)] hover:bg-teal/5">
                    <td className="px-[14px] py-3 font-bold">
                      <Link href={`/customers/${c.id}`} className="text-teal-2 hover:underline">
                        {c.customer_code}
                      </Link>
                    </td>
                    <td className="px-[14px] py-3">
                      <div className="font-bold">{c.nama_pic}</div>
                      <div className="text-[11.5px] text-ink-3">{c.instansi}</div>
                    </td>
                    <td className="px-[14px] py-3">
                      <div className="flex items-center gap-2">
                        <span>{c.whatsapp || <span className="text-ink-3">-</span>}</span>
                        {c.whatsapp && (
                          <WaButton
                            phone={c.whatsapp}
                            text={`Halo ${c.nama_pic || "Kak"} 👋`}
                            label="💬 WA"
                            variant="teal"
                            small
                          />
                        )}
                      </div>
                      <div className="text-[11.5px] text-ink-3">{c.instagram}</div>
                    </td>
                    <td className="px-[14px] py-3">{c.produk_minat}</td>
                    <td className="px-[14px] py-3 text-right font-bold">{rpc(c.potensi_value)}</td>
                    <td className="px-[14px] py-3">
                      <span className={"badge " + s.c}>{s.t}</span>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-[14px] py-10 text-center text-ink-3">
                    Belum ada customer. Klik “Tambah Customer”.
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
