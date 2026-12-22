import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { rp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const profile = await requireProfile();
  const q = (searchParams.q ?? "").trim();
  const supabase = createClient();

  let orders: any[] = [];
  let customers: any[] = [];
  if (q) {
    const [{ data: o }, { data: c }] = await Promise.all([
      supabase
        .from("orders")
        .select("id, work_order_no, status, total, customers(instansi, nama_pic)")
        .ilike("work_order_no", `%${q}%`)
        .limit(25),
      supabase
        .from("customers")
        .select("id, customer_code, nama_pic, instansi, whatsapp, status")
        .or(`nama_pic.ilike.%${q}%,instansi.ilike.%${q}%,customer_code.ilike.%${q}%,whatsapp.ilike.%${q}%`)
        .limit(25),
    ]);
    orders = o ?? [];
    customers = c ?? [];
    // Order yang cocok lewat nama customer (query terpisah agar tetap sederhana)
    const custIds = customers.map((x) => x.id);
    if (custIds.length) {
      const { data: o2 } = await supabase
        .from("orders")
        .select("id, work_order_no, status, total, customers(instansi, nama_pic)")
        .in("customer_id", custIds)
        .limit(25);
      const seen = new Set(orders.map((x) => x.id));
      for (const row of o2 ?? []) if (!seen.has(row.id)) orders.push(row);
    }
  }

  return (
    <>
      <Topbar title="Pencarian" subtitle={q ? `Hasil untuk "${q}"` : "Cari order & customer"} profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        {!q ? (
          <p className="text-[13px] text-ink-3">Ketik kata kunci di kotak pencarian atas (No. WO, nama customer, instansi, atau nomor WA).</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="card">
              <div className="border-b border-[var(--border)] px-[18px] py-[13px]"><h3 className="text-[14px] font-extrabold">Order ({orders.length})</h3></div>
              <div className="divide-y divide-[var(--border)]">
                {orders.map((o) => (
                  <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between px-[18px] py-2.5 hover:bg-teal/5">
                    <span className="text-[13px]"><b className="text-teal-2">{o.work_order_no}</b> · {o.customers?.instansi ?? o.customers?.nama_pic ?? "-"}</span>
                    <span className="text-[12px] text-ink-3">{o.status}</span>
                  </Link>
                ))}
                {orders.length === 0 && <div className="px-[18px] py-6 text-center text-[12.5px] text-ink-3">Tidak ada order cocok.</div>}
              </div>
            </div>

            <div className="card">
              <div className="border-b border-[var(--border)] px-[18px] py-[13px]"><h3 className="text-[14px] font-extrabold">Customer ({customers.length})</h3></div>
              <div className="divide-y divide-[var(--border)]">
                {customers.map((c) => (
                  <Link key={c.id} href={`/customers/${c.id}`} className="flex items-center justify-between px-[18px] py-2.5 hover:bg-teal/5">
                    <span className="text-[13px]"><b className="text-teal-2">{c.nama_pic}</b> · {c.instansi ?? "-"}</span>
                    <span className="text-[12px] text-ink-3">{c.whatsapp ?? ""}</span>
                  </Link>
                ))}
                {customers.length === 0 && <div className="px-[18px] py-6 text-center text-[12.5px] text-ink-3">Tidak ada customer cocok.</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
