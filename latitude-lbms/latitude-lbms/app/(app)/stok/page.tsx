import { redirect } from "next/navigation";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { tgl } from "@/lib/format";
import { ConfirmDelete } from "@/components/confirm-delete";
import { deleteStockMovement } from "@/app/(app)/inventory/actions";

export const dynamic = "force-dynamic";

const num = (n: any) => Number(n ?? 0);

export default async function StokPage() {
  const profile = await requireProfile();
  if (!["owner", "gudang", "produksi"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const [{ data: materials }, { data: inv }, { data: moves }, { data: orders }] = await Promise.all([
    supabase.from("materials").select("id, material_code, nama, kategori, unit, is_active"),
    supabase.from("inventory").select("material_id, qty_on_hand, min_stock, reorder_point, location"),
    supabase.from("stock_movements").select("id, material_id, type, qty, ref_type, ref_order_id, moved_at, notes").order("moved_at", { ascending: false }).limit(40),
    supabase.from("orders").select("id, work_order_no"),
  ]);

  const M = (materials ?? []) as any[];
  const invByMat = new Map<string, any>();
  for (const r of (inv ?? []) as any[]) invByMat.set(r.material_id, r);
  const woById = new Map<string, string>();
  for (const o of (orders ?? []) as any[]) woById.set(o.id, o.work_order_no);
  const matName = new Map<string, { nama: string; unit: string }>();
  for (const m of M) matName.set(m.id, { nama: m.nama, unit: m.unit });

  // Gabung materials + inventory
  const rows = M.filter((m) => m.is_active !== false).map((m) => {
    const i = invByMat.get(m.id) ?? {};
    const onHand = num(i.qty_on_hand);
    const minS = num(i.min_stock);
    const reorder = num(i.reorder_point);
    const threshold = Math.max(minS, reorder);
    const low = threshold > 0 ? onHand <= threshold : onHand <= 0;
    return { id: m.id, code: m.material_code, nama: m.nama, kategori: m.kategori, unit: m.unit, onHand, minS, reorder, threshold, low, location: i.location || "" };
  });
  rows.sort((a, b) => (a.low === b.low ? a.nama.localeCompare(b.nama) : a.low ? -1 : 1));
  const lowRows = rows.filter((r) => r.low);

  const MV = (moves ?? []) as any[];

  const badge = (t: string) =>
    t === "masuk" ? "bg-[#e5f5ec] text-[#167a42]" : t === "keluar" ? "bg-[#fbe7e8] text-[#a5292f]" : "bg-[#eef1f6] text-ink-2";

  return (
    <>
      <Topbar title="Stok & Pemakaian Bahan" subtitle="Pantau stok bahan, alert menipis & riwayat keluar-masuk" profile={profile} />
      <div className="w-full max-w-[1000px] p-6 space-y-6">

        {/* Alert menipis */}
        <div className={"rounded-xl border p-4 " + (lowRows.length ? "border-[#f0c0bf] bg-[#fdf1f1]" : "border-[var(--border)] bg-[var(--bg-2)]")}>
          <div className="flex items-center gap-2">
            <span className="text-[18px]">{lowRows.length ? "⚠️" : "✅"}</span>
            <h2 className="text-[15px] font-extrabold">{lowRows.length ? `${lowRows.length} bahan perlu restock` : "Semua stok aman"}</h2>
          </div>
          {lowRows.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {lowRows.map((r) => (
                <span key={r.id} className="rounded-lg border border-[#f0c0bf] bg-white px-2.5 py-1.5 text-[12.5px]">
                  <b>{r.nama}</b> — sisa <b className="text-[#a5292f]">{r.onHand} {r.unit}</b>{r.threshold > 0 && <span className="text-ink-3"> (min {r.threshold})</span>}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Tabel stok */}
        <div>
          <h2 className="mb-2 text-[16px] font-extrabold">Stok Bahan</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] card p-0">
              <thead><tr className="text-left text-[11px] uppercase text-ink-3">
                <th className="px-4 py-2">Bahan</th><th className="px-4 py-2">Kategori</th>
                <th className="px-4 py-2 text-right">Stok</th><th className="px-4 py-2 text-right">Min</th>
                <th className="px-4 py-2">Lokasi</th><th className="px-4 py-2 text-center">Status</th>
              </tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-3">Belum ada bahan terdaftar. Tambahkan lewat menu Inventory.</td></tr>}
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--border)]">
                    <td className="px-4 py-2"><b>{r.nama}</b> <span className="text-[11px] text-ink-3">{r.code}</span></td>
                    <td className="px-4 py-2 capitalize text-ink-2">{r.kategori}</td>
                    <td className={"px-4 py-2 text-right font-bold " + (r.low ? "text-[#a5292f]" : "")}>{r.onHand} {r.unit}</td>
                    <td className="px-4 py-2 text-right text-ink-3">{r.threshold || "-"}</td>
                    <td className="px-4 py-2 text-ink-2">{r.location || "-"}</td>
                    <td className="px-4 py-2 text-center">
                      {r.low ? <span className="rounded-md bg-[#fbe7e8] px-2 py-0.5 text-[11px] font-bold text-[#a5292f]">Menipis</span>
                             : <span className="rounded-md bg-[#e5f5ec] px-2 py-0.5 text-[11px] font-bold text-[#167a42]">Aman</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11.5px] text-ink-3">Atur stok, minimum & lokasi di menu <Link href="/inventory" className="font-semibold text-[#2bb6a3]">Inventory</Link>.</p>
        </div>

        {/* Riwayat pergerakan */}
        <div>
          <h2 className="mb-2 text-[16px] font-extrabold">Riwayat Keluar-Masuk Terbaru</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] card p-0">
              <thead><tr className="text-left text-[11px] uppercase text-ink-3">
                <th className="px-4 py-2">Tanggal</th><th className="px-4 py-2">Bahan</th>
                <th className="px-4 py-2 text-center">Tipe</th><th className="px-4 py-2 text-right">Qty</th>
                <th className="px-4 py-2">Ref / Catatan</th><th className="px-4 py-2"></th>
              </tr></thead>
              <tbody>
                {MV.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-3">Belum ada riwayat pergerakan stok.</td></tr>}
                {MV.map((m, i) => {
                  const mn = matName.get(m.material_id);
                  const wo = m.ref_order_id ? woById.get(m.ref_order_id) : null;
                  return (
                    <tr key={m.id ?? i} className="border-t border-[var(--border)]">
                      <td className="px-4 py-2 whitespace-nowrap text-ink-2">{tgl(m.moved_at)}</td>
                      <td className="px-4 py-2 font-semibold">{mn?.nama ?? "-"}</td>
                      <td className="px-4 py-2 text-center"><span className={"rounded-md px-2 py-0.5 text-[11px] font-bold capitalize " + badge(m.type)}>{m.type}</span></td>
                      <td className="px-4 py-2 text-right font-bold">{m.type === "keluar" ? "−" : m.type === "masuk" ? "+" : ""}{num(m.qty)} {mn?.unit ?? ""}</td>
                      <td className="px-4 py-2 text-ink-2">{wo ? <span className="font-semibold">{wo}</span> : m.ref_type || ""}{m.notes ? <span className="text-ink-3"> · {m.notes}</span> : ""}</td>
                      <td className="px-4 py-2 text-right">{m.id && <ConfirmDelete action={deleteStockMovement.bind(null, m.id as string)} confirmText="Hapus pergerakan stok ini? Saldo stok akan disesuaikan otomatis." />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
