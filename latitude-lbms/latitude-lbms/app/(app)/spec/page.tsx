import { redirect } from "next/navigation";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SpecPickerPage() {
  const profile = await requireProfile();
  if (!["owner", "sales", "produksi", "marketing"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const { data: orders } = await supabase
    .from("orders")
    .select("id, work_order_no, order_date, status, customers(nama_pic, instansi)")
    .order("order_date", { ascending: false })
    .limit(60);

  const rows = (orders ?? []) as any[];

  return (
    <>
      <Topbar title="Lembar Spesifikasi" subtitle="Buat tech-pack / konsep jahit & bordir otomatis per order" profile={profile} />
      <div className="w-full max-w-[900px] p-6">
        <div className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--bg-2)] p-4 text-[13px] text-ink-2">
          Pilih order di bawah untuk membuat <b>Lembar Spesifikasi Produksi</b> — berisi Konsep Jahit, Konsep Bordir (logo, ukuran, posisi, warna) & referensi desain. Data terisi otomatis, bisa diedit, lalu dicetak/simpan PDF atau disimpan ke order.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] card p-0">
            <thead><tr className="text-left text-[11px] uppercase text-ink-3">
              <th className="px-4 py-2">WO</th><th className="px-4 py-2">Customer</th><th className="px-4 py-2">Tanggal</th><th className="px-4 py-2">Status</th><th className="px-4 py-2"></th>
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-3">Belum ada order.</td></tr>}
              {rows.map((o) => {
                const c: any = o.customers || {};
                return (
                  <tr key={o.id} className="border-t border-[var(--border)]">
                    <td className="px-4 py-2 font-bold">{o.work_order_no}</td>
                    <td className="px-4 py-2">{c.instansi || c.nama_pic || "-"}</td>
                    <td className="px-4 py-2 text-ink-2">{tgl(o.order_date)}</td>
                    <td className="px-4 py-2 capitalize text-ink-2">{o.status}</td>
                    <td className="px-4 py-2 text-right"><Link href={`/spec/${o.id}`} className="rounded-md bg-[#2bb6a3] px-3 py-1.5 text-[12px] font-bold text-[#06201c]">Buat Lembar →</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
