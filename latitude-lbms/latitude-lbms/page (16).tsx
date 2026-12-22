import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddMaterial, AddStock } from "@/components/inventory-forms";
import { rp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const profile = await requireProfile();
  const canManage = profile.role === "owner" || profile.role === "gudang";
  const supabase = createClient();

  const [{ data: materials }, { data: inventory }] = await Promise.all([
    supabase.from("materials").select("id, material_code, nama, kategori, unit, purchase_price").order("material_code", { ascending: true }),
    supabase.from("inventory").select("material_id, qty_on_hand, min_stock"),
  ]);

  const invMap = new Map<string, { qty: number; min: number }>();
  for (const i of inventory ?? []) invMap.set((i as any).material_id, { qty: Number((i as any).qty_on_hand), min: Number((i as any).min_stock) });

  const rows = (materials ?? []).map((m: any) => {
    const inv = invMap.get(m.id) ?? { qty: 0, min: 0 };
    return { ...m, qty: inv.qty, min: inv.min, low: inv.qty <= inv.min };
  });
  const low = rows.filter((r) => r.low);
  const matOpts = rows.map((r) => ({ id: r.id, nama: r.nama, unit: r.unit }));

  return (
    <>
      <Topbar title="Inventory" subtitle="Bahan baku & stok" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Inventory & Bahan Baku</h2>
            <p className="text-[13px] text-ink-2">Stok bahan, aksesori & barang jadi.</p>
          </div>
          {canManage && (
            <div className="flex gap-2">
              <AddMaterial />
              <AddStock materials={matOpts} />
            </div>
          )}
        </div>

        {low.length > 0 && (
          <div className="mb-4 rounded-[12px] border border-[#f0c4c6] bg-[#fbe7e8] px-4 py-3 text-[12.5px] text-[#a5292f]">
            <b>{low.length} bahan menipis</b> di bawah stok minimum: {low.map((r) => r.nama).join(", ")}. Segera restock.
          </div>
        )}

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Kode</th>
                <th className="px-[14px] py-3">Bahan</th>
                <th className="px-[14px] py-3">Kategori</th>
                <th className="px-[14px] py-3 text-right">Stok</th>
                <th className="px-[14px] py-3 text-right">Min</th>
                <th className="px-[14px] py-3 text-right">Harga Beli</th>
                <th className="px-[14px] py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-3 font-bold">{r.material_code}</td>
                  <td className="px-[14px] py-3">{r.nama}</td>
                  <td className="px-[14px] py-3 capitalize text-ink-2">{r.kategori}</td>
                  <td className="px-[14px] py-3 text-right font-bold">{r.qty} {r.unit}</td>
                  <td className="px-[14px] py-3 text-right text-ink-3">{r.min}</td>
                  <td className="px-[14px] py-3 text-right">{rp(r.purchase_price)}</td>
                  <td className="px-[14px] py-3">
                    <span className={"badge " + (r.low ? "bg-[#fbe7e8] text-[#a5292f]" : "bg-[#e5f5ec] text-[#167a42]")}>
                      {r.low ? "Menipis" : "Aman"}
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-[14px] py-10 text-center text-ink-3">Belum ada bahan. {canManage && "Klik “Tambah Bahan”."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
