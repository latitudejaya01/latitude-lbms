import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddProduct, DeleteProduct } from "@/components/add-product";
import { ProductPhoto } from "@/components/product-photo";
import { rp } from "@/lib/format";

export const dynamic = "force-dynamic";

type Product = { id: string; sku: string | null; nama: string; kategori: string | null; base_price: number | null };

export default async function ProductsPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from("products")
    .select("id, sku, nama, kategori, base_price")
    .order("nama", { ascending: true });
  const rows = (data ?? []) as Product[];
  const isOwner = profile.role === "owner";

  // Foto produk (toleran: kolom image_path baru ada di 0019)
  const imgMap = new Map<string, string | null>();
  { const { data: im } = await supabase.from("products").select("id, image_path"); for (const p of im ?? []) imgMap.set((p as any).id, (p as any).image_path ?? null); }

  return (
    <>
      <Topbar title="Katalog Produk" subtitle="Daftar produk & harga acuan" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Katalog Produk</h2>
            <p className="text-[13px] text-ink-2">Produk preset mempercepat pembuatan order & menjaga harga konsisten.</p>
          </div>
          {isOwner && <AddProduct />}
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                {isOwner && <th className="px-[14px] py-3">Foto</th>}
                <th className="px-[14px] py-3">Produk</th>
                <th className="px-[14px] py-3">Kategori</th>
                <th className="px-[14px] py-3">SKU</th>
                <th className="px-[14px] py-3 text-right">Harga Acuan</th>
                {isOwner && <th className="px-[14px] py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border)]">
                  {isOwner && <td className="px-[14px] py-3"><ProductPhoto productId={p.id} path={imgMap.get(p.id) ?? null} /></td>}
                  <td className="px-[14px] py-3 font-bold">{p.nama}</td>
                  <td className="px-[14px] py-3">{p.kategori ?? "-"}</td>
                  <td className="px-[14px] py-3 text-ink-3">{p.sku ?? "-"}</td>
                  <td className="px-[14px] py-3 text-right font-bold">{rp(p.base_price ?? 0)}</td>
                  {isOwner && <td className="px-[14px] py-3 text-right"><DeleteProduct id={p.id} /></td>}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={isOwner ? 6 : 4} className="px-[14px] py-10 text-center text-ink-3">
                    Belum ada produk. {isOwner ? 'Klik "Tambah Produk".' : ""}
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
